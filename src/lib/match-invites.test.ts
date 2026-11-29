import { describe, expect, it } from "vitest";
import { canInviteToMatch, inviteNameMatches, playerFitsMatchCommunity, type InviteMatch } from "./match-invites";

const match: InviteMatch = {
  host_profile_id: "host",
  status: "open",
  city: "Alcobendas",
  club_name: "Club de Pádel La Moraleja",
  club_address: "Av. de Bruselas, 29, Alcobendas, Madrid",
  gender_rule: "open",
};

describe("match invitations", () => {
  it("lets the host and a joined player invite, but not an outsider", () => {
    expect(canInviteToMatch(match, "host", false)).toBe(true);
    expect(canInviteToMatch(match, "player", true)).toBe(true);
    expect(canInviteToMatch(match, "outsider", false)).toBe(false);
  });

  it("does not allow invitations to cancelled or Playtomic-joined matches", () => {
    expect(canInviteToMatch({ ...match, status: "cancelled" }, "host", false)).toBe(false);
    expect(canInviteToMatch({ ...match, joins_on_playtomic: true }, "host", false)).toBe(false);
  });

  it("suggests club members without mixing them into the neighbourhood community", () => {
    const member = { id: "member", locations: ["Spain | Alcobendas | Club de Pádel La Moraleja"] };
    const neighbour = { id: "neighbour", locations: ["Spain | Madrid | La Moraleja"] };
    expect(playerFitsMatchCommunity(match, member)).toBe(true);
    expect(playerFitsMatchCommunity(match, neighbour)).toBe(false);
  });

  it("suggests neighbourhood players for a neighbourhood match", () => {
    const neighbourhoodMatch = { ...match, club_name: "El Soto Padel", city: "Madrid" };
    const member = { id: "member", locations: ["Spain | Madrid | La Moraleja"] };
    const elsewhere = { id: "elsewhere", locations: ["Spain | Madrid | Salamanca"] };
    expect(playerFitsMatchCommunity(neighbourhoodMatch, member)).toBe(true);
    expect(playerFitsMatchCommunity(neighbourhoodMatch, elsewhere)).toBe(false);
  });

  it("respects a women-only match when suggesting players", () => {
    const womenOnly = { ...match, gender_rule: "women_only" };
    const locations = ["Spain | Alcobendas | Club de Pádel La Moraleja"];
    expect(playerFitsMatchCommunity(womenOnly, { id: "woman", gender: "woman", locations })).toBe(true);
    expect(playerFitsMatchCommunity(womenOnly, { id: "man", gender: "man", locations })).toBe(false);
  });

  it("finds names regardless of accents and letter case", () => {
    expect(inviteNameMatches("Mido", "mi")).toBe(true);
    expect(inviteNameMatches("María", "maria")).toBe(true);
    expect(inviteNameMatches("Nadine", "max")).toBe(false);
  });
});

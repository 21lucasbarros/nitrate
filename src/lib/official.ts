import { sameUsername } from "@/utils/username";

/** a conta oficial do Nitrate: o selo de verificado é exclusivo dela */
export const OFFICIAL_USERNAME = "nitrate";

/** o @ não diferencia maiúsculas de minúsculas: @Nitrate e @nitrate são o mesmo perfil */
export function isOfficialProfile(username: string | null | undefined): boolean {
  return sameUsername(username, OFFICIAL_USERNAME);
}

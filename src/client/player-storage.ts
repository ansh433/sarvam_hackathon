const TOKEN_KEY = "player-token";

/** The token is the player's whole identity, so clearing it starts a new player. */
export const loadToken = (): string | null => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token: string): void => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = (): void => localStorage.removeItem(TOKEN_KEY);

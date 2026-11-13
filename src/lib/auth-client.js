// Sign-in integration point. No customer authentication API exists yet.
// When it does, replace the body of signIn() with the real request (and return the session/user it gives you).
export class AuthNotConfiguredError extends Error {
  constructor() {
    super(
      "Sign in isn’t available yet. You can still browse and check out as a guest.",
    );
  }
}
export async function signIn(input) {
  void input;
  throw new AuthNotConfiguredError();
}

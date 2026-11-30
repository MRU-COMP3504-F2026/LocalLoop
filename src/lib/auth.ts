import { accountTypesForEmail, clearAccountRole, clearBusinessId } from "@/lib/database";
import { supabase } from "@/lib/utils";

export type AuthResult = {
  userId: string;
  profileId: number;
  needsConfirmation: boolean;
};

function numericId() {
  return Date.now() * 1000 + Math.floor(Math.random() * 1000);
}

const ALREADY_REGISTERED = "An account already exists. Sign in instead.";

export async function signUpAccount(input: {
  name: string;
  email: string;
  phone?: string;
  password: string;
  accountType: "business" | "client";
}): Promise<AuthResult> {
  const existingTypes = await accountTypesForEmail(input.email);
  if (existingTypes.includes(input.accountType)) {
    throw new Error(ALREADY_REGISTERED);
  }

  const auth = existingTypes.length > 0
    ? await signInExisting(
        input.email,
        input.password,
        "Use the password from your existing account to add this one.",
      )
    : await createAuthUser(input);

  const profileId = numericId();
  const { error: profileError } = await supabase.from("User").insert({
    user_id: profileId,
    name: input.name,
    email: input.email,
    phone_number: input.phone?.trim() ?? "",
    account_type: input.accountType,
  });

  if (profileError) {
    if (/duplicate|unique/i.test(profileError.message)) throw new Error(ALREADY_REGISTERED);
    throw profileError;
  }

  return { ...auth, profileId };
}

async function createAuthUser(input: {
  name: string;
  email: string;
  password: string;
  accountType: "business" | "client";
}): Promise<AuthResult> {
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      emailRedirectTo: `${window.location.origin}/login`,
      data: { name: input.name, account_type: input.accountType },
    },
  });

  if (error) {
    if (/already registered|already exists/i.test(error.message)) {
      return continueExistingAuth(input.email, input.password);
    }
    if (/invalid input syntax for type bigint/i.test(error.message)) {
      return { userId: "", profileId: 0, needsConfirmation: true };
    }
    if (/email rate limit/i.test(error.message)) {
      throw new Error("Signup emails are paused for about an hour. Nothing was saved yet. Wait and try once.");
    }
    throw error;
  }

  if (data.user && data.user.identities && data.user.identities.length === 0) {
    return continueExistingAuth(input.email, input.password);
  }

  const userId = data.user?.id;
  if (!userId) throw new Error("Account was not created.");
  return { userId, profileId: 0, needsConfirmation: !data.session };
}

async function continueExistingAuth(email: string, password: string): Promise<AuthResult> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    if (error && /confirm/i.test(error.message)) {
      return { userId: "", profileId: 0, needsConfirmation: true };
    }
    throw new Error(ALREADY_REGISTERED);
  }
  return { userId: data.user.id, profileId: 0, needsConfirmation: !data.session };
}

async function signInExisting(
  email: string,
  password: string,
  failureMessage = ALREADY_REGISTERED,
): Promise<AuthResult> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) throw new Error(failureMessage);
  return { userId: data.user.id, profileId: 0, needsConfirmation: !data.session };
}

export async function signInAccount(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.session;
}

export async function signOutAccount() {
  clearBusinessId();
  clearAccountRole();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

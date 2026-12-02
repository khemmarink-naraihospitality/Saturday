import type { User } from '@supabase/supabase-js';

/**
 * Who the sign-in provider (Google, Microsoft) says this person is. A person
 * can't choose their own display name or photo (user request 2-Dec-2026): both
 * come from the account they sign in with. Read from the identity itself, which
 * `auth.updateUser` can't change, rather than from user_metadata, which a client
 * can overwrite. An email/password account has no provider: its name is set by
 * an admin and `name` / `avatar` are null here.
 */
export interface ProviderProfile {
    name: string | null;
    avatar: string | null;
}

export const providerProfile = (user: User | null | undefined): ProviderProfile | null => {
    const identity = user?.identities?.find(i => i.provider === 'google')
        ?? user?.identities?.find(i => i.provider === 'azure');
    if (!identity) return null;
    const d = (identity.identity_data ?? {}) as Record<string, unknown>;
    const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
    return {
        name: text(d.full_name) ?? text(d.name),
        avatar: text(d.avatar_url) ?? text(d.picture),
    };
};

/** The name to show for someone: the provider's, else what the session carries. */
export const accountName = (user: User): string =>
    providerProfile(user)?.name
    || user.user_metadata?.full_name
    || user.user_metadata?.name
    || user.email?.split('@')[0]
    || 'User';

import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useUserStore } from '../../store/useUserStore';
import { X, UserCog, Camera } from 'lucide-react';
import { AvatarCropModal } from './AvatarCropModal';
import { useThemeStore } from '../../store/useThemeStore';
import { PALETTES } from '../../lib/palettes';
import { chooseAccountPalette } from '../../lib/uiTheme';
import { ThemeChoiceCard } from '../common/ThemeChoice';
import { providerProfile } from '../../lib/providerProfile';

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

const formatRole = (role?: string) => {
    if (!role) return 'User';
    return role.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
};

interface ProfileSettingsModalProps {
    onClose: () => void;
}

export const ProfileSettingsModal = ({ onClose }: ProfileSettingsModalProps) => {
    const { user } = useAuth();
    const { currentUser, setUser } = useUserStore();
    const palette = useThemeStore(state => state.palette);

    // Name and photo come from the sign-in account (lib/providerProfile.ts); they aren't editable here
    const fromProvider = providerProfile(user);
    const photoLocked = !!fromProvider?.avatar;
    const [message, setMessage] = useState({ type: '', text: '' });
    const [avatarUrl, setAvatarUrl] = useState(
        currentUser.avatar?.startsWith('http') ? currentUser.avatar : user?.user_metadata?.avatar_url
    );
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    // Holds the picked file while the user frames it in the crop modal; the
    // upload only happens once they confirm the crop.
    const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const userAvatar = avatarUrl;
    const userInitials = (currentUser.name || user?.email?.split('@')[0] || 'U').charAt(0).toUpperCase();

    const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = ''; // allow re-selecting the same file later
        if (!file || !user?.id) return;

        if (!file.type.startsWith('image/')) {
            setMessage({ type: 'error', text: 'Please choose an image file.' });
            return;
        }
        if (file.size > MAX_AVATAR_BYTES) {
            setMessage({ type: 'error', text: 'Image must be under 5MB.' });
            return;
        }

        setMessage({ type: '', text: '' });
        setPendingAvatarFile(file);
    };

    const handleCroppedAvatar = async (blob: Blob) => {
        if (!user?.id) return;

        setUploadingAvatar(true);
        setMessage({ type: '', text: '' });

        // The cropper always outputs JPEG, so the extension is fixed rather
        // than derived from the original filename.
        // Unique filename per upload (rather than a fixed name) so the public
        // URL changes too — otherwise the browser/CDN would keep showing the
        // old cached image at the same URL after a re-upload.
        const path = `${user.id}/${Date.now()}.jpg`;

        const { error: uploadError } = await supabase.storage
            .from('avatars')
            .upload(path, blob, { contentType: 'image/jpeg' });
        if (uploadError) {
            setUploadingAvatar(false);
            setMessage({ type: 'error', text: 'Upload failed: ' + uploadError.message });
            return;
        }

        const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path);

        const [{ error: dbError }, authResult] = await Promise.all([
            supabase.from('profiles').update({ avatar_url: publicUrl }).eq('id', user.id),
            supabase.auth.updateUser({ data: { avatar_url: publicUrl } })
        ]);

        setUploadingAvatar(false);

        if (dbError) {
            setMessage({ type: 'error', text: 'Failed to save avatar: ' + dbError.message });
            return;
        }
        if (authResult.error) {
            console.error('Failed to sync auth avatar metadata:', authResult.error);
        }

        setAvatarUrl(publicUrl);
        setUser({ ...currentUser, avatar: publicUrl });
        setPendingAvatarFile(null);
        setMessage({ type: 'success', text: 'Profile photo updated' });
    };

    return createPortal(
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
            <div style={{
                backgroundColor: 'hsl(var(--color-bg-surface))',
                borderRadius: '8px',
                width: '480px',
                maxWidth: '90vw',
                maxHeight: '85vh',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
                border: '1px solid hsl(var(--color-border))',
                overflow: 'hidden'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid hsl(var(--color-border))' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <UserCog size={18} />
                        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'hsl(var(--color-text-primary))' }}>Profile Settings</h3>
                    </div>
                    <button onClick={onClose} className="icon-btn"><X size={20} /></button>
                </div>

                <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '20px' }}>
                        <div
                            onClick={() => !photoLocked && !uploadingAvatar && fileInputRef.current?.click()}
                            style={{
                                position: 'relative', width: '56px', height: '56px', borderRadius: '28%', flexShrink: 0,
                                cursor: photoLocked || uploadingAvatar ? 'default' : 'pointer'
                            }}
                        >
                            <div style={{
                                width: '100%', height: '100%', borderRadius: '28%', overflow: 'hidden',
                                border: '1px solid hsl(var(--color-border))',
                                backgroundColor: userAvatar ? 'transparent' : 'hsl(var(--color-brand-primary))',
                                color: 'white', fontSize: '20px', fontWeight: 600,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                opacity: uploadingAvatar ? 0.5 : 1
                            }}>
                                {userAvatar ? (
                                    <img src={userAvatar} alt="Profile" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : userInitials}
                            </div>
                            {!photoLocked && (
                            <div style={{
                                position: 'absolute', bottom: -2, right: -2, width: '22px', height: '22px', borderRadius: '50%',
                                backgroundColor: 'hsl(var(--color-brand-primary))', border: '2px solid hsl(var(--color-bg-surface))',
                                display: 'flex', alignItems: 'center', justifyContent: 'center'
                            }}>
                                <Camera size={11} color="white" />
                            </div>
                            )}
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleAvatarSelect}
                                style={{ display: 'none' }}
                            />
                        </div>
                        <div>
                            <div style={{ fontSize: '15px', fontWeight: 600, color: 'hsl(var(--color-text-primary))' }}>{currentUser.name}</div>
                            <div style={{
                                display: 'inline-flex', marginTop: '4px', padding: '2px 8px', borderRadius: '10px',
                                fontSize: '11px', fontWeight: 600, backgroundColor: 'hsl(var(--color-bg-subtle))',
                                border: '1px solid hsl(var(--color-border))', color: 'hsl(var(--color-text-secondary))'
                            }}>
                                {formatRole(currentUser.system_role)}
                            </div>
                        </div>
                    </div>

                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '6px', color: 'hsl(var(--color-text-primary))' }}>Display name</label>
                    <div style={{
                        padding: '9px 12px', borderRadius: '6px', border: '1px solid hsl(var(--color-border))',
                        fontSize: '14px', backgroundColor: 'hsl(var(--color-bg-subtle))', color: 'hsl(var(--color-text-tertiary))'
                    }}>
                        {currentUser.name}
                    </div>
                    <div style={{ fontSize: '12px', color: 'hsl(var(--color-text-tertiary))', margin: '4px 0 16px' }}>
                        {fromProvider ? `Your name${photoLocked ? ' and photo come' : ' comes'} from your sign-in account.` : 'Your name is set by your administrator.'}
                    </div>

                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '6px', color: 'hsl(var(--color-text-primary))' }}>Email</label>
                    <div style={{
                        padding: '9px 12px', borderRadius: '6px', border: '1px solid hsl(var(--color-border))',
                        fontSize: '14px', backgroundColor: 'hsl(var(--color-bg-subtle))', color: 'hsl(var(--color-text-tertiary))'
                    }}>
                        {currentUser.email || user?.email}
                    </div>

                    {/* Theme: applies at once */}
                    <div style={{ marginTop: '22px', paddingTop: '18px', borderTop: '1px solid hsl(var(--color-border))' }}>
                        <div style={{ fontSize: '13px', fontWeight: 600, color: 'hsl(var(--color-text-primary))' }}>Theme</div>
                        <div style={{ fontSize: '12px', color: 'hsl(var(--color-text-tertiary))', margin: '2px 0 10px' }}>
                            Colours for your account only. Dark mode still switches with the moon button.
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                            {PALETTES.map(p => (
                                <ThemeChoiceCard key={p.id} palette={p} selected={palette === p.id} onSelect={() => chooseAccountPalette(user?.id, p.id)} />
                            ))}
                        </div>
                    </div>

                    {message.text && (
                        <div style={{
                            marginTop: '14px', padding: '8px 12px', borderRadius: '6px', fontSize: '12px',
                            backgroundColor: message.type === 'success' ? 'hsl(var(--color-status-green-bg) / 0.12)' : 'hsl(var(--color-status-red-bg) / 0.12)',
                            color: message.type === 'success' ? 'hsl(var(--color-status-green-bg))' : 'hsl(var(--color-status-red-bg))',
                            border: `1px solid ${message.type === 'success' ? 'hsl(var(--color-status-green-bg) / 0.3)' : 'hsl(var(--color-status-red-bg) / 0.3)'}`
                        }}>
                            {message.text}
                        </div>
                    )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', padding: '14px 20px', borderTop: '1px solid hsl(var(--color-border))' }}>
                    <button
                        onClick={onClose}
                        style={{ padding: '8px 16px', borderRadius: '4px', border: '1px solid hsl(var(--color-border))', background: 'transparent', cursor: 'pointer', fontSize: '13px', color: 'hsl(var(--color-text-primary))' }}
                    >
                        Close
                    </button>
                </div>
            </div>

            {pendingAvatarFile && (
                <AvatarCropModal
                    file={pendingAvatarFile}
                    saving={uploadingAvatar}
                    onCancel={() => setPendingAvatarFile(null)}
                    onConfirm={handleCroppedAvatar}
                />
            )}
        </div>,
        document.body
    );
};

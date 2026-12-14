import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import ProfileHeader from '@/components/ProfileHeader';
import ProfileActions from '@/components/ProfileActions';
import SafeComponent from '@/components/SafeComponent';
import { useAdminRole, ADMIN_ROLE_LABELS } from '@/hooks/useAdminRole';
import { checkAndAwardProfileComplete } from '@/services/profileCompletionService';

const Profile = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, updateUser, logout, loading, refreshProfile } = useAuth();
  const { adminRole, loading: adminLoading } = useAdminRole();
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [editedEmail, setEditedEmail] = useState('');

  React.useEffect(() => {
    if (user && !loading) {
      refreshProfile();
      checkAndAwardProfileComplete();
    }
  }, []);

  React.useEffect(() => {
    if (!loading && !user) {
      navigate('/?auth=required', { replace: true });
      return;
    }
    if (user) {
      setEditedName(user.name || '');
      setEditedEmail(user.email || '');
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">{t('common.loading')}</div>
      </div>
    );
  }
  if (!user) return null;

  const handleSave = async () => {
    await updateUser({ name: editedName, email: editedEmail });
    setIsEditing(false);
  };
  const handleCancel = () => {
    setEditedName(user.name || '');
    setEditedEmail(user.email || '');
    setIsEditing(false);
  };

  const displayName = user.name || user.email?.split('@')[0] || 'User';
  const displayEmail = user.email || '';

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-md mx-auto">
        <div className="sticky top-3 left-3 z-20 w-fit ml-3 pt-3">
          <Button
            onClick={() => navigate(-1)}
            variant="ghost"
            size="icon"
            className="rounded-full bg-card/50 backdrop-blur-sm border border-border/50 hover:bg-card/80 text-foreground shadow-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </div>

        <SafeComponent componentName="ProfileHeader">
          <ProfileHeader
            user={user}
            displayName={displayName}
            displayEmail={displayEmail}
            isEditing={isEditing}
            editedName={editedName}
            editedEmail={editedEmail}
            onEditedNameChange={setEditedName}
            onEditedEmailChange={setEditedEmail}
            onEditToggle={() => setIsEditing(!isEditing)}
            onSave={handleSave}
            onCancel={handleCancel}
            onAvatarUpdate={refreshProfile}
          />
        </SafeComponent>

        <div className="px-4 pb-6 -mt-4 space-y-4 relative z-10">
          {!adminLoading && adminRole && (
            <Button
              onClick={() => navigate('/admin')}
              variant="outline"
              className="w-full justify-between px-4 py-3 h-auto border-primary/40 bg-primary/5 hover:bg-primary/10"
            >
              <span className="flex items-center gap-2 font-semibold">
                <ShieldCheck className="h-5 w-5 text-primary" />
                {t('profile.adminArea')}
              </span>
              <span className="text-xs text-muted-foreground">
                {ADMIN_ROLE_LABELS[adminRole]}
              </span>
            </Button>
          )}

          <SafeComponent componentName="ProfileActions">
            <ProfileActions onLogout={logout} />
          </SafeComponent>
        </div>
      </div>
    </div>
  );
};

export default Profile;

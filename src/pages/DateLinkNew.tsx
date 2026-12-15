import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Link2, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import LoadingSpinner from '@/components/LoadingSpinner';
import MoodPicker from '@/components/dateLink/MoodPicker';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { getUserName } from '@/utils/typeHelpers';
import { safeFirstWord } from '@/lib/utils';
import { STALE_TIMES } from '@/config/queryConfig';
import { EMPTY_MOOD, normalizeDateLinkCategory, type DateLinkMood } from '@/lib/dateLink';
import { createDateLink } from '@/services/dateLinkService';

/** Step one of a date link: the creator picks their own mood. */
const DateLinkNew: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const { appState } = useApp();
  const category = normalizeDateLinkCategory(searchParams.get('category'));
  const [mood, setMood] = useState<DateLinkMood>(EMPTY_MOOD);
  const [creating, setCreating] = useState(false);

  const liveLocation = appState.userLocation;
  const { data: homeLocation, isLoading: locationLoading } = useQuery({
    queryKey: ['date-link-home-location', user?.id],
    enabled: !!user && !liveLocation,
    staleTime: STALE_TIMES.DYNAMIC,
    queryFn: async () => {
      const { data } = await supabase
        .from('user_preferences')
        .select('home_latitude, home_longitude')
        .eq('user_id', user!.id)
        .maybeSingle();
      return data?.home_latitude && data?.home_longitude
        ? { latitude: Number(data.home_latitude), longitude: Number(data.home_longitude) }
        : null;
    },
  });
  const location = liveLocation ?? homeLocation ?? null;

  if (authLoading) return <LoadingSpinner />;
  if (!user) {
    navigate('/?auth=required', { replace: true });
    return null;
  }

  const handleCreate = async () => {
    if (!location) return;
    setCreating(true);
    try {
      const token = await createDateLink({
        creatorId: user.id,
        creatorName: safeFirstWord(getUserName(user), 'H!Outz'),
        category,
        mood,
        latitude: location.latitude,
        longitude: location.longitude,
      });
      navigate(`/d/${token}`, { replace: true });
    } catch (error) {
      console.error('Failed to create date link:', error);
      toast({ variant: 'destructive', title: t('dateLink.createError') });
      setCreating(false);
    }
  };

  const openContactPlanner = () => {
    try { window.sessionStorage.setItem('hioutz-situational-category', category); } catch {}
    navigate('/plan-date?mode=single');
  };

  return (
    <main className="px-4 py-5">
      <div className="max-w-md mx-auto space-y-6">
        <Link
          to="/home"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden />
          {t('dateLink.backHome')}
        </Link>

        <header className="space-y-1.5">
          <p className="text-xs font-medium uppercase tracking-wide text-primary">
            {t(`home.situational.${category}.label`)}
          </p>
          <h1 className="text-2xl font-bold text-foreground leading-tight">{t('dateLink.createTitle')}</h1>
          <p className="text-sm text-muted-foreground">{t('dateLink.createSubtitle')}</p>
        </header>

        <MoodPicker category={category} value={mood} onChange={setMood} />

        {!location && !locationLoading ? (
          <Card className="border-accent/30 bg-accent/5">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" aria-hidden />
                <div>
                  <p className="text-sm font-semibold text-foreground">{t('dateLink.needLocationTitle')}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{t('dateLink.needLocationDesc')}</p>
                </div>
              </div>
              <Button variant="outline" className="w-full" onClick={() => navigate('/preferences?focus=location')}>
                {t('dateLink.setLocation')}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Button
            size="lg"
            className="w-full min-h-[52px]"
            onClick={handleCreate}
            disabled={creating || !location}
          >
            <Link2 className="w-4 h-4 mr-2" aria-hidden />
            {creating ? t('dateLink.creating') : t('dateLink.createButton')}
          </Button>
        )}

        <button
          type="button"
          onClick={openContactPlanner}
          className="block w-full text-center text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
        >
          {t('dateLink.planWithContact')}
        </button>
      </div>
    </main>
  );
};

export default DateLinkNew;

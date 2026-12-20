import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link2, Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { STALE_TIMES } from '@/config/queryConfig';
import { computePendingDateLinkResults, fetchLatestOwnDateLink } from '@/services/dateLinkService';

/** Shows the creator's newest date link on Home: still waiting, or answered. */
const DateLinkStatusCard: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: link } = useQuery({
    queryKey: ['date-link-latest', user?.id],
    enabled: !!user,
    staleTime: STALE_TIMES.DYNAMIC,
    refetchOnMount: 'always',
    queryFn: () => fetchLatestOwnDateLink(user!.id),
    // Notice the date's answer while the app is open.
    refetchOnWindowFocus: true,
    refetchInterval: query => (query.state.data && !query.state.data.hasResults ? 15_000 : false),
  });

  // The date is waiting for the suggestions: work them out right away, without
  // the creator having to open the link first.
  const userId = user?.id;
  const answeredToken = link?.guestSubmitted && !link.hasResults ? link.token : null;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    computePendingDateLinkResults(userId)
      .then(done => {
        if (done > 0 && !cancelled) {
          void queryClient.invalidateQueries({ queryKey: ['date-link-latest'] });
          void queryClient.invalidateQueries({ queryKey: ['date-link'] });
        }
      })
      .catch(err => console.error('Pending date link check failed:', err));
    return () => { cancelled = true; };
  }, [userId, answeredToken, queryClient]);

  if (!link) return null;

  const answered = link.guestSubmitted;
  const Icon = answered ? Sparkles : Link2;
  const title = answered
    ? t('dateLink.homeAnsweredTitle', { name: link.guestName || t('dateLink.yourDate') })
    : t('dateLink.homeWaitingTitle');

  return (
    <Card className={answered ? 'border-primary/40 bg-primary/5' : 'border-border/50'}>
      <CardContent className="p-4 flex items-center gap-3">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary/15">
          <Icon className="h-5 w-5 text-primary" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground leading-tight">{title}</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {answered ? t('dateLink.homeAnsweredDesc') : t('dateLink.homeWaitingDesc')}
          </p>
        </div>
        <Button
          size="sm"
          variant={answered ? 'default' : 'outline'}
          className="min-h-[44px] flex-shrink-0"
          onClick={() => navigate(`/d/${link.token}`)}
        >
          {answered ? t('dateLink.homeView') : t('dateLink.homeOpen')}
        </Button>
      </CardContent>
    </Card>
  );
};

export default DateLinkStatusCard;

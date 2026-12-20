import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Clock, SearchX, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import EmptyState from '@/components/EmptyState';
import LoadingSpinner from '@/components/LoadingSpinner';
import MoodPicker from '@/components/dateLink/MoodPicker';
import SuggestionCard from '@/components/dateLink/SuggestionCard';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { cn, safeFirstWord } from '@/lib/utils';
import { EMPTY_MOOD, getDateLinkMoodOptions, type DateLinkMood } from '@/lib/dateLink';
import { summarizeGroupAnswers, type GroupSuggestion } from '@/lib/groupPlan';
import { fetchGroupPlan, submitGroupMood } from '@/services/groupPlanService';
import type { SituationalCategoryId } from '@/lib/situationalCategories';

const POLL_MS = 5_000;

interface GroupPlanPanelProps {
  groupId: string;
}

/**
 * Mood and shared suggestions of a group date. The list is stored on the
 * server, so every member sees exactly the same places.
 */
const GroupPlanPanel: React.FC<GroupPlanPanelProps> = ({ groupId }) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [mood, setMood] = useState<DateLinkMood>(EMPTY_MOOD);
  const [submitting, setSubmitting] = useState(false);

  const { data: plan, isLoading, isError } = useQuery({
    queryKey: ['group-plan', groupId, user?.id],
    enabled: !!user && !!groupId,
    queryFn: () => fetchGroupPlan(groupId),
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    // The list changes whenever another member answers — keep it current.
    refetchInterval: query => {
      const current = query.state.data;
      if (!current || ['cancelled', 'completed'].includes(current.status)) return false;
      return summarizeGroupAnswers(current.members, user?.id).allAnswered ? false : POLL_MS;
    },
  });

  if (isLoading) return <LoadingSpinner />;
  if (isError || !plan) {
    return <EmptyState icon={SearchX} title={t('groupPlan.loadError')} description={t('groupPlan.loadErrorDesc')} />;
  }

  const summary = summarizeGroupAnswers(plan.members, user?.id);
  const closed = ['cancelled', 'completed'].includes(plan.status);
  const canAnswer = summary.isMember && !summary.mineAnswered && !closed;

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const status = await submitGroupMood(groupId, mood);
      if (status === 'already_submitted') toast({ title: t('groupPlan.alreadySubmitted') });
      else if (status === 'not_member') toast({ variant: 'destructive', title: t('groupPlan.notMember') });
      else if (status === 'closed') toast({ variant: 'destructive', title: t('groupPlan.closed') });
      else if (status !== 'ok') toast({ variant: 'destructive', title: t('dateLink.submitError') });
      await queryClient.invalidateQueries({ queryKey: ['group-plan', groupId] });
    } catch (error) {
      console.error('Failed to submit group mood:', error);
      toast({ variant: 'destructive', title: t('dateLink.submitError') });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <section className="space-y-3">
        <p className="text-sm text-muted-foreground">
          {t('groupPlan.intro', { category: t(`home.situational.${plan.category}.label`) })}
        </p>
        <p className="text-sm font-medium text-foreground flex items-center gap-1.5" role="status">
          <Users className="w-4 h-4 text-primary" aria-hidden />
          {t('groupPlan.answered', { answered: summary.answered, total: summary.total })}
        </p>
        <ul className="flex flex-wrap gap-2">
          {plan.members.filter(m => m.invitationStatus !== 'declined').map(m => (
            <li
              key={m.userId}
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs',
                m.answered ? 'border-primary/40 bg-primary/10 text-primary' : 'border-border/60 bg-muted/30 text-muted-foreground',
              )}
            >
              {m.answered ? <Check className="w-3 h-3" aria-hidden /> : <Clock className="w-3 h-3" aria-hidden />}
              {m.userId === user?.id ? t('groupPlan.you') : safeFirstWord(m.name ?? '', t('groupPlan.someone'))}
            </li>
          ))}
        </ul>
      </section>

      {canAnswer && (
        <section className="space-y-5">
          <MoodPicker category={plan.category} value={mood} onChange={setMood} />
          <Button size="lg" className="w-full min-h-[52px]" onClick={handleSubmit} disabled={submitting}>
            {submitting ? t('dateLink.submitting') : t('dateLink.submit')}
          </Button>
        </section>
      )}

      {plan.results ? (
        <section className="space-y-4">
          <header className="space-y-1">
            <h2 className="text-xl font-bold text-foreground leading-tight">{t('groupPlan.resultsTitle')}</h2>
            <p className="text-sm text-muted-foreground">
              {t('groupPlan.sameForAll')}{' '}
              {summary.allAnswered
                ? t('groupPlan.basedOnAll', { total: summary.total })
                : t('groupPlan.basedOn', { answered: summary.answered, total: summary.total })}
            </p>
          </header>
          {plan.results.length > 0 ? (
            <ul className="space-y-4">
              {plan.results.map(venue => (
                <SuggestionCard
                  key={venue.id}
                  venue={venue}
                  reason={groupReason(venue, plan.category, t)}
                  showDetails
                />
              ))}
            </ul>
          ) : (
            <EmptyState icon={SearchX} title={t('dateLink.noResultsTitle')} description={t('dateLink.noResultsDesc')} />
          )}
        </section>
      ) : (
        !canAnswer && (
          <EmptyState
            icon={summary.mineAnswered ? Check : Clock}
            title={summary.mineAnswered ? t('dateLink.guestWaitingTitle') : t('groupPlan.waitingTitle')}
            description={t('groupPlan.waitingDesc')}
          />
        )
      )}
    </div>
  );
};

function groupReason(
  venue: GroupSuggestion,
  category: SituationalCategoryId,
  t: (key: string, options?: Record<string, unknown>) => string,
): string {
  if (!venue.match) return '';
  const options = getDateLinkMoodOptions(category);
  const picks = options.mainItems.filter(i => venue.match!.picks.includes(i.id)).map(i => t(i.nameKey));
  const vibes = options.vibes.filter(v => venue.match!.vibes.includes(v.id)).map(v => t(v.nameKey));
  const parts: string[] = [];
  if (picks.length && venue.match.who === 'all') {
    parts.push(t('groupPlan.reasonAll', { picks: picks.join(', ') }));
  } else if (picks.length && venue.match.who === 'some') {
    parts.push(t('groupPlan.reasonSome', { n: venue.match.count, of: venue.match.of, picks: picks.join(', ') }));
  } else {
    parts.push(t('dateLink.reasonNone'));
  }
  if (vibes.length) parts.push(t('dateLink.reasonVibes', { vibes: vibes.join(', ') }));
  return parts.join(' • ');
}

export default GroupPlanPanel;

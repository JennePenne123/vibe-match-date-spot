import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Clock, Heart, Link2Off, MapPin, SearchX, Share2, Sparkles, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import LoadingSpinner from '@/components/LoadingSpinner';
import EmptyState from '@/components/EmptyState';
import MoodPicker from '@/components/dateLink/MoodPicker';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { shareWithFallback } from '@/lib/shareWithFallback';
import { getVenueFallbackImage } from '@/utils/venueImageFallback';
import {
  EMPTY_MOOD,
  buildDateLinkUrl,
  getDateLinkMoodOptions,
  sharedMoodPicks,
  type DateLinkMood,
  type DateLinkResult,
} from '@/lib/dateLink';
import {
  computeAndSaveDateLinkResults,
  fetchDateLink,
  submitGuestMood,
  type DateLinkView,
} from '@/services/dateLinkService';

const POLL_MS = 4_000;

const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen bg-background">
    <main className="max-w-md mx-auto px-4 py-6 space-y-6">
      <p className="text-lg font-bold text-foreground">
        H!<span className="text-primary">Outz</span>
      </p>
      {children}
    </main>
  </div>
);

const ResultCard: React.FC<{ venue: DateLinkResult; isCreator: boolean; category: DateLinkView['category'] }> = ({ venue, isCreator, category }) => {
  const { t } = useTranslation();
  const reason = venue.reason || (() => {
    if (!venue.match) return '';
    const options = getDateLinkMoodOptions(category);
    const picks = options.mainItems.filter(i => venue.match!.picks.includes(i.id)).map(i => t(i.nameKey));
    const vibes = options.vibes.filter(v => venue.match!.vibes.includes(v.id)).map(v => t(v.nameKey));
    const parts: string[] = [];
    if (picks.length && venue.match.who === 'both') parts.push(t('dateLink.reasonBoth', { picks: picks.join(', ') }));
    else if (picks.length && venue.match.who === 'one') parts.push(t('dateLink.reasonOne', { picks: picks.join(', ') }));
    else parts.push(t('dateLink.reasonNone'));
    if (vibes.length) parts.push(t('dateLink.reasonVibes', { vibes: vibes.join(', ') }));
    return parts.join(' • ');
  })();
  const image = venue.image || getVenueFallbackImage({ id: venue.id, name: venue.name, cuisine_type: venue.cuisine });
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    [venue.name, venue.address].filter(Boolean).join(', '),
  )}`;

  return (
    <li>
      <Card className="overflow-hidden border-border/50">
        <div className="relative h-36 bg-muted">
          <img src={image} alt="" loading="lazy" className="h-full w-full object-cover" />
          {typeof venue.score === 'number' && (
            <span className="absolute top-3 right-3 rounded-full bg-background/85 backdrop-blur px-3 py-1 text-xs font-semibold text-primary">
              {t('dateLink.match', { score: venue.score })}
            </span>
          )}
        </div>
        <CardContent className="p-4 space-y-2.5">
          <div>
            <h3 className="text-base font-semibold text-foreground leading-tight">{venue.name}</h3>
            <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2">
              {venue.cuisine && <span>{venue.cuisine}</span>}
              {typeof venue.rating === 'number' && venue.rating > 0 && (
                <span className="inline-flex items-center gap-0.5">
                  <Star className="w-3 h-3 text-accent" aria-hidden />
                  {venue.rating.toFixed(1)}
                </span>
              )}
            </p>
          </div>
          {venue.address && venue.address !== venue.name && (
            <p className="text-xs text-muted-foreground flex items-start gap-1.5">
              <MapPin className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" aria-hidden />
              {venue.address}
            </p>
          )}
          {reason && (
            <p className="text-sm text-foreground/90 flex items-start gap-1.5">
              <Sparkles className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" aria-hidden />
              {reason}
            </p>
          )}
          <div className="flex gap-2 pt-1">
            <Button asChild variant="outline" size="sm" className="flex-1 min-h-[44px]">
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer">{t('dateLink.openMaps')}</a>
            </Button>
            {isCreator && (
              <Button asChild size="sm" className="flex-1 min-h-[44px]">
                <Link to={`/venue/${venue.id}`}>{t('dateLink.details')}</Link>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </li>
  );
};

const SharedPicks: React.FC<{ link: DateLinkView }> = ({ link }) => {
  const { t } = useTranslation();
  if (!link.creatorMood || !link.guestMood) return null;
  const shared = sharedMoodPicks(link.creatorMood, link.guestMood);
  const options = getDateLinkMoodOptions(link.category);
  const labels = [
    ...options.mainItems
      .filter(i => shared[options.mainField].includes(i.id))
      .map(i => t(i.nameKey)),
    ...options.vibes.filter(v => shared.vibes.includes(v.id)).map(v => t(v.nameKey)),
  ];

  return (
    <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm">
      {labels.length > 0 ? (
        <>
          <p className="font-medium text-foreground flex items-center gap-1.5">
            <Heart className="w-4 h-4 text-primary" aria-hidden />
            {t('dateLink.sharedPicks')}
          </p>
          <p className="text-muted-foreground mt-1">{labels.join(' · ')}</p>
        </>
      ) : (
        <p className="text-muted-foreground">{t('dateLink.noSharedPicks')}</p>
      )}
    </div>
  );
};

const SharePanel: React.FC<{ link: DateLinkView }> = ({ link }) => {
  const { t, i18n } = useTranslation();
  const url = buildDateLinkUrl(link.token);
  const text = t('dateLink.shareText');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: t('dateLink.copied') });
    } catch {
      toast({ title: t('shareSheet.copyFailed'), description: url, variant: 'destructive' });
    }
  };

  const share = () => shareWithFallback(
    { text, url },
    navigator.share?.bind(navigator),
    copy,
  );

  return (
    <section className="space-y-4">
      <header className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-xs font-medium text-accent">
          <Clock className="w-3.5 h-3.5" aria-hidden />
          {t('dateLink.waitingBadge')}
        </span>
        <h1 className="text-2xl font-bold text-foreground leading-tight">{t('dateLink.shareTitle')}</h1>
        <p className="text-sm text-muted-foreground">{t('dateLink.shareDesc')}</p>
      </header>

      <div className="rounded-xl border border-border/60 bg-muted/30 px-3 py-3 text-xs text-muted-foreground break-all" data-testid="date-link-url">
        {url}
      </div>

      <Button className="w-full min-h-[48px]" onClick={share}>
        <Share2 className="w-4 h-4 mr-2" aria-hidden />
        {t('dateLink.share')}
      </Button>
      <Button asChild variant="outline" className="w-full min-h-[48px]">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t('dateLink.whatsapp')}
        </a>
      </Button>

      <p className="text-xs text-muted-foreground text-center">
        {t('dateLink.validUntil', {
          date: new Date(link.expiresAt).toLocaleDateString(i18n.language, { day: '2-digit', month: '2-digit', year: 'numeric' }),
        })}
      </p>
    </section>
  );
};

const DateLink: React.FC = () => {
  const { token = '' } = useParams<{ token: string }>();
  const { t } = useTranslation();
  const { user, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ['date-link', token, user?.id ?? 'guest'];

  const [mood, setMood] = useState<DateLinkMood>(EMPTY_MOOD);
  const [guestName, setGuestName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [computeFailed, setComputeFailed] = useState(false);
  const computing = useRef(false);

  const { data: link, isLoading, isError } = useQuery({
    queryKey,
    enabled: !authLoading && !!token,
    queryFn: () => fetchDateLink(token),
    // Coming back to the page (e.g. from the messenger) checks at once.
    refetchOnWindowFocus: true,
    refetchOnMount: 'always',
    // Keep checking while one side is still waiting for the other.
    refetchInterval: query => {
      const current = query.state.data;
      return current && !current.results && !current.expired ? POLL_MS : false;
    },
  });

  const runCompute = useCallback(async (current: DateLinkView) => {
    if (computing.current || !user) return;
    computing.current = true;
    setComputeFailed(false);
    try {
      await computeAndSaveDateLinkResults(current, user.id);
      await queryClient.invalidateQueries({ queryKey: ['date-link', token] });
      await queryClient.invalidateQueries({ queryKey: ['date-link-latest'] });
    } catch (error) {
      console.error('Failed to compute date link results:', error);
      setComputeFailed(true);
    } finally {
      computing.current = false;
    }
  }, [queryClient, token, user]);

  // Both moods are in → the creator's device works out the shared suggestions.
  useEffect(() => {
    if (link?.isCreator && link.guestSubmitted && !link.results && !computeFailed) {
      void runCompute(link);
    }
  }, [link, computeFailed, runCompute]);

  if (authLoading || isLoading) return <LoadingSpinner />;

  if (isError || !link) {
    return (
      <Shell>
        <EmptyState icon={Link2Off} title={t('dateLink.notFoundTitle')} description={t('dateLink.notFoundDesc')} />
        <Button asChild variant="outline" className="w-full"><Link to="/">{t('dateLink.backHome')}</Link></Button>
      </Shell>
    );
  }

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const status = await submitGuestMood(link.token, guestName, mood);
      if (status === 'already_submitted') toast({ title: t('dateLink.alreadySubmitted') });
      else if (status !== 'ok') toast({ variant: 'destructive', title: t('dateLink.submitError') });
      await queryClient.invalidateQueries({ queryKey: ['date-link', token] });
    } catch (error) {
      console.error('Failed to submit mood:', error);
      toast({ variant: 'destructive', title: t('dateLink.submitError') });
    } finally {
      setSubmitting(false);
    }
  };

  const guestLabel = link.guestName || t('dateLink.yourDate');
  const footer = link.isCreator ? (
    <Button asChild variant="outline" className="w-full"><Link to="/home">{t('dateLink.backHome')}</Link></Button>
  ) : (
    <Button asChild variant="outline" className="w-full"><Link to="/">{t('dateLink.tryApp')}</Link></Button>
  );

  // 1. Suggestions are ready — the same view for both.
  if (link.results) {
    return (
      <Shell>
        <header className="space-y-1">
          <h1 className="text-2xl font-bold text-foreground leading-tight">{t('dateLink.resultsTitle')}</h1>
          <p className="text-sm text-muted-foreground">
            {t('dateLink.resultsFor', { a: link.creatorName, b: guestLabel })} · {t(`home.situational.${link.category}.label`)}
          </p>
        </header>
        <SharedPicks link={link} />
        {link.results.length > 0 ? (
          <ul className="space-y-4">
            {link.results.map(venue => <ResultCard key={venue.id} venue={venue} isCreator={link.isCreator} category={link.category} />)}
          </ul>
        ) : (
          <>
            <EmptyState icon={SearchX} title={t('dateLink.noResultsTitle')} description={t('dateLink.noResultsDesc')} />
            {link.isCreator && (
              <Button className="w-full" onClick={() => void runCompute(link)}>{t('dateLink.retry')}</Button>
            )}
          </>
        )}
        {footer}
      </Shell>
    );
  }

  // 2. Creator: share the link, or wait while the suggestions are worked out.
  if (link.isCreator) {
    if (!link.guestSubmitted) {
      return <Shell><SharePanel link={link} />{footer}</Shell>;
    }
    return (
      <Shell>
        {computeFailed ? (
          <>
            <EmptyState icon={SearchX} title={t('dateLink.computeError')} description={t('dateLink.noResultsDesc')} />
            <Button className="w-full" onClick={() => void runCompute(link)}>{t('dateLink.retry')}</Button>
          </>
        ) : (
          <div className="py-16 text-center space-y-4" role="status">
            <Sparkles className="w-8 h-8 text-primary mx-auto animate-pulse" aria-hidden />
            <p className="text-sm text-muted-foreground">{t('dateLink.computing')}</p>
          </div>
        )}
        {footer}
      </Shell>
    );
  }

  // 3. Invited person, already answered → waiting for the creator.
  if (link.guestSubmitted) {
    return (
      <Shell>
        <EmptyState
          icon={Check}
          title={t('dateLink.guestWaitingTitle')}
          description={t('dateLink.guestWaitingDesc', { name: link.creatorName })}
        />
        {footer}
      </Shell>
    );
  }

  if (link.expired) {
    return (
      <Shell>
        <EmptyState icon={Clock} title={t('dateLink.expiredTitle')} description={t('dateLink.expiredDesc')} />
        {footer}
      </Shell>
    );
  }

  // 4. Invited person picks their mood.
  return (
    <Shell>
      <header className="space-y-1.5">
        <h1 className="text-2xl font-bold text-foreground leading-tight">
          {t('dateLink.guestTitle', { name: link.creatorName })}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t('dateLink.guestSubtitle', { category: t(`home.situational.${link.category}.label`) })}
        </p>
      </header>

      <div className="space-y-2">
        <Label htmlFor="date-link-name">{t('dateLink.yourName')}</Label>
        <Input
          id="date-link-name"
          value={guestName}
          maxLength={40}
          autoComplete="given-name"
          placeholder={t('dateLink.namePlaceholder')}
          onChange={e => setGuestName(e.target.value)}
        />
      </div>

      <MoodPicker category={link.category} value={mood} onChange={setMood} />

      <Button size="lg" className="w-full min-h-[52px]" onClick={handleSubmit} disabled={submitting}>
        {submitting ? t('dateLink.submitting') : t('dateLink.submit')}
      </Button>

      <p className="text-xs text-muted-foreground text-center">
        {t('dateLink.privacyNote')}{' '}
        <Link to="/datenschutz" className="underline underline-offset-4">{t('dateLink.privacyLink')}</Link>
      </p>
    </Shell>
  );
};

export default DateLink;

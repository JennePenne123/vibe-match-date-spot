import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useFriends } from '@/hooks/useFriends';
import { Button } from '@/components/ui/button';
import UpcomingDatesCard from '@/components/home/UpcomingDatesCard';
import PendingInvitesCard from '@/components/home/PendingInvitesCard';
import { PendingRatingsCard } from '@/components/home/PendingRatingsCard';
import { VisitCheckInCard } from '@/components/home/VisitCheckInCard';
import LocationPermissionBanner from '@/components/home/LocationPermissionBanner';
import DateProposalsList from '@/components/date-planning/DateProposalsList';
import DateProposalCreation from '@/components/date-planning/DateProposalCreation';
import PartnerSelection from '@/components/date-planning/PartnerSelection';
import SituationalQuickActions from '@/components/home/SituationalQuickActions';
import DateLinkStatusCard from '@/components/home/DateLinkStatusCard';
import { useToast } from '@/hooks/use-toast';
import { useBreakpoint } from '@/hooks/use-mobile';
import { useAutoLocationUpdate } from '@/hooks/useAutoLocation';
import ErrorBoundary from '@/components/ErrorBoundary';

const HomeContent: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const { toast } = useToast();
  const { friends } = useFriends();
  const { isMobile, isDesktop } = useBreakpoint();
  useAutoLocationUpdate();

  const [showPartnerSelection, setShowPartnerSelection] = useState(false);
  const [showProposalCreation, setShowProposalCreation] = useState(false);
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>('');
  const [selectedPartnerIds, setSelectedPartnerIds] = useState<string[]>([]);
  const [dateMode, setDateMode] = useState<'single' | 'group'>('single');
  const [invitationSentTrigger, setInvitationSentTrigger] = useState(0);

  const handlePartnerSelectionContinue = () => {
    if (selectedPartnerId) {
      setShowPartnerSelection(false);
      setShowProposalCreation(true);
    }
  };

  const handleProposalSent = () => {
    setShowProposalCreation(false);
    setSelectedPartnerId('');
    toast({
      title: t('home.proposalSentTitle'),
      description: t('home.proposalSentDesc'),
      duration: 3000,
    });
  };

  const handleProposalAccepted = (sessionId: string) => {
    const params = new URLSearchParams({ sessionId, planningMode: 'collaborative', fromProposal: 'true' });
    navigate(`/plan-date?${params.toString()}`, {
      state: { sessionId, planningMode: 'collaborative', fromProposal: true },
    });
  };

  const handleInvitationSent = useCallback(() => {
    setInvitationSentTrigger(prev => prev + 1);
  }, []);

  const handleBackToModeSelection = () => {
    setShowPartnerSelection(false);
    setShowProposalCreation(false);
    setSelectedPartnerId('');
  };

  useEffect(() => {
    if (location.state?.toastData) {
      const { title, description, duration } = location.state.toastData;
      toast({ title, description, duration });
      if (title?.includes('Invitation') || title?.includes('sent')) handleInvitationSent();
      navigate('/home', { replace: true, state: {} });
    }
    if (location.state?.startPlanning && location.state?.preselectedPartnerId) {
      setSelectedPartnerId(location.state.preselectedPartnerId);
      setShowProposalCreation(true);
      navigate('/home', { replace: true, state: {} });
    }
  }, [location.state, toast, navigate, handleInvitationSent]);

  const proposalsSection = (
    <ErrorBoundary
      level="component"
      fallback={
        <div className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
          {t('proposals.noProposalsDesc')}
        </div>
      }
    >
      <DateProposalsList
        onProposalAccepted={handleProposalAccepted}
        onInvitationSent={handleInvitationSent}
        key={invitationSentTrigger}
      />
    </ErrorBoundary>
  );

  if (showProposalCreation && selectedPartnerId) {
    const selectedFriend = friends.find(f => f.id === selectedPartnerId);
    return (
      <main className="p-6">
        <div className={isMobile ? 'max-w-md mx-auto space-y-6' : 'max-w-4xl mx-auto space-y-6'}>
          <DateProposalCreation
            recipientId={selectedPartnerId}
            recipientName={selectedFriend?.name || 'Friend'}
            onProposalSent={handleProposalSent}
            onBack={handleBackToModeSelection}
          />
        </div>
      </main>
    );
  }

  if (showPartnerSelection) {
    return (
      <main className="p-6">
        <div className={isMobile ? 'max-w-md mx-auto space-y-6' : 'max-w-4xl mx-auto space-y-6'}>
          <div className="flex justify-start mb-4">
            <Button variant="outline" onClick={handleBackToModeSelection}>{t('home.backToStart')}</Button>
          </div>
          <PartnerSelection
            friends={friends}
            selectedPartnerId={selectedPartnerId}
            selectedPartnerIds={selectedPartnerIds}
            dateMode={dateMode}
            loading={false}
            onPartnerChange={setSelectedPartnerId}
            onPartnerIdsChange={setSelectedPartnerIds}
            onDateModeChange={setDateMode}
            onContinue={handlePartnerSelectionContinue}
          />
        </div>
      </main>
    );
  }

  return (
    <main className="px-4 py-5 md:px-6 lg:px-8">
      <div className={isMobile ? 'max-w-md mx-auto space-y-5' : 'max-w-4xl mx-auto space-y-6'}>
        <LocationPermissionBanner />

        <ErrorBoundary level="component" fallback={null}>
          <PendingInvitesCard />
        </ErrorBoundary>

        <ErrorBoundary level="component" fallback={null}>
          <DateLinkStatusCard />
        </ErrorBoundary>

        <SituationalQuickActions />

        <div className="space-y-5 pt-2">
          {isDesktop ? (
            <div className="grid grid-cols-2 gap-5">
              <UpcomingDatesCard key="upcoming-dates-v2" />
              {proposalsSection}
            </div>
          ) : (
            <>
              <UpcomingDatesCard key="upcoming-dates-v2" />
              {proposalsSection}
            </>
          )}

          <VisitCheckInCard />
          <PendingRatingsCard />
        </div>
      </div>
    </main>
  );
};

export default HomeContent;

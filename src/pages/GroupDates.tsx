import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, Plus, MessageCircle, Calendar, ScanLine, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useAuth } from '@/contexts/AuthContext';
import { useGroupDatePlanning, DateGroup } from '@/hooks/useGroupDatePlanning';
import GroupChatPanel from '@/components/GroupChatPanel';
import GroupQRScanner from '@/components/group-date/GroupQRScanner';
import GroupInviteQRDialog from '@/components/group-date/GroupInviteQRDialog';
import FairnessBadge from '@/components/group-date/FairnessBadge';
import VetoFeedbackBanner from '@/components/group-date/VetoFeedbackBanner';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate, useSearchParams } from 'react-router-dom';
import GroupPlanPanel from '@/components/group-date/GroupPlanPanel';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { FairnessLevel } from '@/components/group-date/FairnessBadge';

/** Derive a fairness label from merged_preferences metadata */
function getGroupFairnessLabel(group: DateGroup): FairnessLevel | null {
  const meta = group.merged_preferences?._consensusMetadata;
  if (!meta) return null;

  const memberCount = meta.memberCount || group.max_members;
  const sharedCuisines = meta.sharedCuisines?.length || 0;

  // Simple heuristic based on available metadata
  if (sharedCuisines >= 3) return 'perfect_consensus';
  if (sharedCuisines >= 1) return 'good_consensus';
  if (meta.vetoedCuisines?.length > 0) return 'acceptable';
  return 'compromised';
}

function getVetoData(group: DateGroup) {
  const meta = group.merged_preferences?._consensusMetadata;
  if (!meta) return null;
  return {
    vetoedCuisines: meta.vetoedCuisines || [],
    dietaryRestrictions: meta.dietaryUnion || [],
  };
}

const GroupDates: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { getUserGroups, loading } = useGroupDatePlanning();
  const [groups, setGroups] = useState<DateGroup[]>([]);
  // Which group is open, and on which tab, lives in the URL so links land there.
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedGroupId = searchParams.get('open');
  const tab = searchParams.get('tab') === 'chat' ? 'chat' : 'plan';
  const openGroup = (id: string | null, nextTab?: 'plan' | 'chat') =>
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (id) next.set('open', id); else next.delete('open');
      if (id && nextTab === 'chat') next.set('tab', 'chat'); else next.delete('tab');
      return next;
    }, { replace: true });
  const [scannerOpen, setScannerOpen] = useState(false);
  const [qrGroup, setQrGroup] = useState<DateGroup | null>(null);

  useEffect(() => {
    if (user) {
      getUserGroups().then(setGroups);
    }
  }, [user, getUserGroups]);

  const statusLabel = (status: string) => {
    switch (status) {
      case 'planning': return { label: 'Planung', variant: 'secondary' as const };
      case 'venue_selected': return { label: 'Venue gewählt', variant: 'default' as const };
      case 'confirmed': return { label: 'Bestätigt', variant: 'default' as const };
      case 'completed': return { label: 'Abgeschlossen', variant: 'outline' as const };
      default: return { label: status, variant: 'secondary' as const };
    }
  };

  // Aggregate veto info across all groups for a summary banner
  const vetoData = groups.reduce(
    (acc, g) => {
      const vd = getVetoData(g);
      if (vd) {
        vd.vetoedCuisines.forEach((c: string) => acc.cuisines.add(c));
        vd.dietaryRestrictions.forEach((d: string) => acc.dietary.add(d));
      }
      return acc;
    },
    { cuisines: new Set<string>(), dietary: new Set<string>() }
  );
  const totalVetoCuisines = vetoData.cuisines.size;
  const totalDietary = vetoData.dietary.size;

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 pb-2">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-2xl font-bold text-foreground">
            {t('nav.groupDates', 'Gruppen-Dates')}
          </h1>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setScannerOpen(true)} className="gap-1.5">
              <ScanLine className="w-4 h-4" />
              Scannen
            </Button>
            <Button size="sm" onClick={() => navigate('/plan-date')} className="gap-1.5">
              <Plus className="w-4 h-4" />
              Neu
            </Button>
          </div>
        </div>

        {/* Veto Feedback Banner – shows when groups have active veto filters */}
        {groups.length > 0 && (totalVetoCuisines > 0 || totalDietary > 0) && (
          <VetoFeedbackBanner
            vetoedCount={totalVetoCuisines}
            vetoedCuisines={[...vetoData.cuisines]}
            dietaryRestrictions={[...vetoData.dietary]}
            className="mb-3"
          />
        )}
      </div>

      <ScrollArea className="flex-1">
        {loading ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : groups.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center px-6">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Users className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground text-sm mb-4">
              {t('groupDates.emptyText', 'Noch keine Gruppen-Pläne. Erstelle einen über "Wohin?"!')}
            </p>
            <Button onClick={() => navigate('/plan-date')} className="gap-2">
              <Plus className="w-4 h-4" />
              {t('groupDates.createGroup', 'Gruppen-Plan erstellen')}
            </Button>
            <Button variant="outline" onClick={() => setScannerOpen(true)} className="mt-2 gap-2">
              <ScanLine className="w-4 h-4" />
              QR-Code scannen
            </Button>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {groups.map(group => {
              const status = statusLabel(group.status);
              const fairness = getGroupFairnessLabel(group);
              return (
                <Card
                  key={group.id}
                  className="cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => openGroup(group.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Users className="w-4 h-4 text-primary shrink-0" />
                          <h3 className="font-semibold text-sm truncate text-foreground">
                            {group.name}
                          </h3>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            {group.max_members} Personen
                          </span>
                          {group.proposed_date && (
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(group.proposed_date).toLocaleDateString('de-DE')}
                            </span>
                          )}
                          <span>{formatDistanceToNow(new Date(group.created_at), { addSuffix: true })}</span>
                        </div>
                        {/* Fairness Badge + Compatibility */}
                        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                          {fairness && <FairnessBadge qualityLabel={fairness} />}
                          {group.group_compatibility_score > 0 && (
                            <span className="text-[10px] font-medium text-primary">
                              {Math.round(group.group_compatibility_score)}% Kompatibilität
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <Badge variant={status.variant}>{status.label}</Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs gap-1"
                          onClick={(e) => { e.stopPropagation(); setQrGroup(group); }}
                        >
                          <QrCode className="w-3 h-3" />
                          QR
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs gap-1"
                          onClick={(e) => { e.stopPropagation(); openGroup(group.id, 'chat'); }}
                        >
                          <MessageCircle className="w-3 h-3" />
                          Chat
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </ScrollArea>

      {/* Group sheet: shared suggestions first, chat second */}
      <Sheet open={!!selectedGroupId} onOpenChange={(open) => !open && openGroup(null)}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-2xl p-0 flex flex-col">
          <SheetHeader className="px-4 pt-4 pb-2">
            <SheetTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              {groups.find(g => g.id === selectedGroupId)?.name || t('nav.groupDates', 'Gruppen-Dates')}
            </SheetTitle>
          </SheetHeader>
          {selectedGroupId && (
            <Tabs
              value={tab}
              onValueChange={(value) => openGroup(selectedGroupId, value === 'chat' ? 'chat' : 'plan')}
              className="flex-1 min-h-0 flex flex-col"
            >
              <TabsList className="mx-4 grid grid-cols-2">
                <TabsTrigger value="plan">{t('groupPlan.tabPlan')}</TabsTrigger>
                <TabsTrigger value="chat">{t('groupPlan.tabChat')}</TabsTrigger>
              </TabsList>
              <TabsContent value="plan" className="flex-1 min-h-0 overflow-y-auto px-4 pt-3">
                <GroupPlanPanel groupId={selectedGroupId} />
              </TabsContent>
              <TabsContent value="chat" className="flex-1 min-h-0">
                <GroupChatPanel groupId={selectedGroupId} />
              </TabsContent>
            </Tabs>
          )}
        </SheetContent>
      </Sheet>

      <GroupQRScanner open={scannerOpen} onOpenChange={setScannerOpen} />
      <GroupInviteQRDialog
        open={!!qrGroup}
        onOpenChange={(open) => !open && setQrGroup(null)}
        groupName={qrGroup?.name || 'Gruppe'}
        inviteToken={qrGroup?.invite_token}
      />
    </div>
  );
};

export default GroupDates;

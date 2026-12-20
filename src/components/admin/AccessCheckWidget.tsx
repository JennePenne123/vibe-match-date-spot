import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { STALE_TIMES } from '@/config/queryConfig';
import { ShieldCheck, ShieldAlert, ShieldQuestion } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { de } from 'date-fns/locale';
import {
  type AccessCheckRow,
  type AccessCheckState,
  describeAccessFinding,
  getAccessCheckState,
} from '@/lib/accessCheck';

const STATE_COPY: Record<AccessCheckState, { label: string; text: string }> = {
  never: { label: 'Noch kein Lauf', text: 'Die tägliche Prüfung ist noch nicht gelaufen.' },
  stale: {
    label: 'Prüfung steht',
    text: 'Die Prüfung ist seit über 36 Stunden nicht gelaufen. Neue Lücken werden gerade nicht erkannt.',
  },
  ok: {
    label: 'Keine Auffälligkeiten',
    text: 'Fremde sehen nur, was bewusst für sie freigegeben ist.',
  },
  alert: {
    label: 'Auffälligkeiten',
    text: 'Etwas ist für Fremde erreichbar, das nicht freigegeben wurde.',
  },
  error: { label: 'Prüfung fehlgeschlagen', text: 'Der letzte Lauf ist mit einem Fehler abgebrochen.' },
};

export const AccessCheckWidget: React.FC = () => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-access-checks'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('security_access_checks')
        .select('id, ran_at, status, findings, relations_checked, functions_checked, error_message, notified_at')
        .order('ran_at', { ascending: false })
        .limit(14);
      if (error) throw error;
      return (data ?? []) as unknown as AccessCheckRow[];
    },
    staleTime: STALE_TIMES.ADMIN,
  });

  const latest = data?.[0] ?? null;
  const state = getAccessCheckState(latest);
  const copy = STATE_COPY[state];
  const good = state === 'ok';
  const Icon = good ? ShieldCheck : state === 'never' || state === 'stale' ? ShieldQuestion : ShieldAlert;
  const findings = Array.isArray(latest?.findings) ? latest.findings : [];

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Icon className={`h-4 w-4 ${good ? 'text-primary' : 'text-destructive'}`} />
            Tägliche Zugriffsprüfung
          </CardTitle>
          {!isLoading && !error && (
            <Badge
              variant={good ? 'outline' : 'destructive'}
              className={good ? 'border-emerald-500/30 text-emerald-400' : undefined}
            >
              {copy.label}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : error ? (
          <p className="text-sm text-destructive">Ergebnis konnte nicht geladen werden.</p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Jeden Morgen versucht die Prüfung als nicht angemeldeter Besucher und als fremder
              angemeldeter Nutzer, jeden Datenbereich und jede Admin-Auswertung zu lesen. {copy.text}
            </p>
            {latest && (
              <p className="text-xs text-muted-foreground">
                Letzter Lauf {formatDistanceToNow(new Date(latest.ran_at), { addSuffix: true, locale: de })} ·{' '}
                {latest.relations_checked} Lesezugriffe und {latest.functions_checked} Server-Funktionen geprüft
                {latest.notified_at ? ' · Admins per E-Mail informiert' : ''}
              </p>
            )}
            {latest?.error_message && (
              <p className="text-sm text-destructive break-words">{latest.error_message}</p>
            )}
            {findings.length > 0 && (
              <ul className="space-y-2">
                {findings.map((f, i) => (
                  <li
                    key={`${f.role}-${f.kind}-${f.object}-${i}`}
                    className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm break-words"
                  >
                    {describeAccessFinding(f)}
                  </li>
                ))}
              </ul>
            )}
            {data && data.length > 1 && (
              <div className="flex flex-wrap gap-1.5" aria-label="Verlauf der letzten Läufe">
                {data.map((row) => (
                  <span
                    key={row.id}
                    title={`${new Date(row.ran_at).toLocaleString('de-DE')} · ${row.status}`}
                    className={`h-2.5 w-2.5 rounded-full ${row.status === 'ok' ? 'bg-emerald-500' : 'bg-destructive'}`}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
};

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

type FlagResult = {
  enabled: boolean;
  previewBypass: boolean;
  metadata: Record<string, unknown>;
};

const DISABLED: FlagResult = { enabled: false, previewBypass: false, metadata: {} };

/** Normalises the `get_feature_flag` answer; anything unexpected counts as "off". */
export function parseFeatureFlagResponse(data: unknown): FlagResult {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return DISABLED;
  const row = data as Record<string, unknown>;
  const metadata =
    row.metadata && typeof row.metadata === 'object' && !Array.isArray(row.metadata)
      ? (row.metadata as Record<string, unknown>)
      : {};
  return {
    enabled: row.enabled === true,
    previewBypass: row.preview_bypass === true,
    metadata,
  };
}

/**
 * Reads a feature flag through an authenticated edge function.
 * The table itself is admin-only; the function returns just on/off plus
 * display-only metadata. A `?preview=<token>` bypass is checked against an
 * encrypted server secret, so the expected token never reaches the browser or DB.
 */
export async function fetchFeatureFlag(flagKey: string, previewToken: string | null): Promise<FlagResult> {
  // Anonymous visitors may not call the function – treat that as "flag disabled".
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return DISABLED;

  const { data, error } = await supabase.functions.invoke('get-feature-flag', {
    body: { flagKey, previewToken: previewToken ?? undefined },
  });
  if (error) return DISABLED;
  return parseFeatureFlagResponse(data);
}

export function useFeatureFlag(flagKey: string) {
  const previewToken =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('preview')
      : null;

  const query = useQuery({
    queryKey: ['feature-flag', flagKey, previewToken],
    queryFn: () => fetchFeatureFlag(flagKey, previewToken),
    retry: false,
    staleTime: 5 * 60 * 1000, // 5min
    gcTime: 30 * 60 * 1000,
  });

  const previewBypass = Boolean(query.data?.previewBypass);

  return {
    enabled: Boolean(query.data?.enabled) || previewBypass,
    metadata: query.data?.metadata ?? {},
    isLoading: query.isLoading,
    isPreviewBypass: previewBypass,
  };
}

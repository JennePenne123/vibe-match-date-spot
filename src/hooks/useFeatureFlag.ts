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
 * Reads a feature flag through the `get_feature_flag` RPC.
 * The table itself is admin-only; the RPC returns just on/off plus display-only
 * metadata, and checks a `?preview=<token>` bypass server-side so the expected
 * token never reaches the browser.
 */
export function useFeatureFlag(flagKey: string) {
  const previewToken =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('preview')
      : null;

  const query = useQuery({
    queryKey: ['feature-flag', flagKey, previewToken],
    queryFn: async (): Promise<FlagResult> => {
      // Anonymous visitors may not call the RPC – treat that as "flag disabled".
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return DISABLED;

      const { data, error } = await supabase.rpc('get_feature_flag', {
        _flag_key: flagKey,
        _preview_token: previewToken ?? undefined,
      });
      if (error) return DISABLED;
      return parseFeatureFlagResponse(data);
    },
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

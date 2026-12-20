import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import i18n from '@/i18n';
import { submitGroupMood } from '@/services/groupPlanService';
import { EMPTY_MOOD, parseMood } from '@/lib/dateLink';
import type { SituationalCategoryId } from '@/lib/situationalCategories';

/** Active situational category of the current planning session (ephemeral). */
const readSituationalCategory = (): SituationalCategoryId | null => {
  if (typeof window === 'undefined') return null;
  try {
    return (window.sessionStorage.getItem('hioutz-situational-category') as SituationalCategoryId | null) || null;
  } catch {
    return null;
  }
};

export interface GroupMember {
  id: string;
  user_id: string;
  group_id: string;
  role: string;
  invitation_status: string;
  preferences_submitted: boolean;
  preferences_data: any;
  profile?: { name: string; avatar_url: string | null };
}

export interface DateGroup {
  id: string;
  name: string;
  creator_id: string;
  venue_id: string | null;
  proposed_date: string | null;
  max_members: number;
  status: string;
  invite_token?: string | null;
  group_compatibility_score: number;
  merged_preferences: any;
  category?: string;
  results?: unknown;
  created_at: string;
  members?: GroupMember[];
}

export interface GroupMessage {
  id: string;
  group_id: string;
  sender_id: string;
  message: string;
  read_by: string[];
  created_at: string;
  sender_profile?: { name: string; avatar_url: string | null };
}

export const useGroupDatePlanning = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [currentGroup, setCurrentGroup] = useState<DateGroup | null>(null);
  const [groupMembers, setGroupMembers] = useState<GroupMember[]>([]);
  const [groupMessages, setGroupMessages] = useState<GroupMessage[]>([]);

  const createGroup = useCallback(async (
    name: string,
    friendIds: string[],
    location: { latitude: number; longitude: number } | null,
  ) => {
    if (!user) return null;
    // The server needs to know where to search; without it no shared list exists.
    if (!location) {
      toast.error(i18n.t('groupPlan.needLocation'));
      return null;
    }
    if (friendIds.length < 1 || friendIds.length > 5) {
      toast.error('Gruppe muss 2-6 Personen haben (inkl. dir)');
      return null;
    }

    setLoading(true);
    try {
      // Create the group
      const { data: group, error: groupError } = await supabase
        .from('date_groups')
        .insert({
          name,
          creator_id: user.id,
          max_members: friendIds.length + 1,
          status: 'planning',
          category: readSituationalCategory() ?? 'food',
        })
        .select()
        .single();

      if (groupError) throw groupError;

      // Only the creator can read this; the server uses it to find places.
      const { error: locationError } = await supabase
        .from('date_group_locations')
        .insert({ group_id: group.id, latitude: location.latitude, longitude: location.longitude });

      if (locationError) throw locationError;

      // Add creator as first member
      const memberInserts = [
        { group_id: group.id, user_id: user.id, role: 'creator', invitation_status: 'accepted' },
        ...friendIds.map(fid => ({ group_id: group.id, user_id: fid, role: 'member', invitation_status: 'pending' })),
      ];

      const { error: membersError } = await supabase
        .from('date_group_members')
        .insert(memberInserts);

      if (membersError) throw membersError;

      setCurrentGroup(group);
      toast.success(`Gruppe "${name}" erstellt! Einladungen verschickt.`);
      return group;
    } catch (err: any) {
      console.error('Failed to create group:', err);
      toast.error(
        err?.message
          ? `Gruppe konnte nicht erstellt werden: ${err.message}`
          : 'Gruppe konnte nicht erstellt werden'
      );
      return null;
    } finally {
      setLoading(false);
    }
  }, [user]);

  const loadGroup = useCallback(async (groupId: string) => {
    setLoading(true);
    try {
      const { data: group, error } = await supabase
        .from('date_groups')
        .select('*')
        .eq('id', groupId)
        .single();

      if (error) throw error;
      setCurrentGroup(group);

      // Load members with profiles
      const { data: members } = await supabase
        .from('date_group_members')
        .select('*')
        .eq('group_id', groupId);

      if (members) {
        // Fetch profiles for all members
        const userIds = members.map(m => m.user_id);
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, name, avatar_url')
          .in('id', userIds);

        const membersWithProfiles = members.map(m => ({
          ...m,
          profile: profiles?.find(p => p.id === m.user_id) || undefined,
        }));
        setGroupMembers(membersWithProfiles);
      }

      return group;
    } catch (err) {
      console.error('Failed to load group:', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const respondToInvitation = useCallback(async (groupId: string, accept: boolean) => {
    if (!user) return;
    try {
      const { error } = await supabase
        .from('date_group_members')
        .update({ invitation_status: accept ? 'accepted' : 'declined' })
        .eq('group_id', groupId)
        .eq('user_id', user.id);

      if (error) throw error;
      toast.success(accept ? 'Einladung angenommen!' : 'Einladung abgelehnt');
    } catch (err) {
      console.error('Failed to respond to invitation:', err);
      toast.error('Fehler beim Aktualisieren');
    }
  }, [user]);

  /** Sends the member's mood; the server stores the shared suggestions. */
  const submitPreferences = useCallback(async (groupId: string, preferences: any) => {
    if (!user) return;
    try {
      const status = await submitGroupMood(groupId, { ...EMPTY_MOOD, ...parseMood(preferences) });
      if (status !== 'ok' && status !== 'already_submitted') throw new Error(status);
      toast.success('Präferenzen gespeichert!');
    } catch (err) {
      console.error('Failed to submit preferences:', err);
      toast.error('Fehler beim Speichern');
    }
  }, [user]);

  const sendGroupMessage = useCallback(async (groupId: string, message: string) => {
    if (!user || !message.trim()) return;
    try {
      const { error } = await supabase
        .from('date_group_messages')
        .insert({
          group_id: groupId,
          sender_id: user.id,
          message: message.trim(),
        });

      if (error) throw error;
    } catch (err) {
      console.error('Failed to send group message:', err);
      toast.error('Nachricht konnte nicht gesendet werden');
    }
  }, [user]);

  const loadGroupMessages = useCallback(async (groupId: string) => {
    try {
      const { data: messages } = await supabase
        .from('date_group_messages')
        .select('*')
        .eq('group_id', groupId)
        .order('created_at', { ascending: true });

      if (messages) {
        const senderIds = [...new Set(messages.map(m => m.sender_id))];
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, name, avatar_url')
          .in('id', senderIds);

        const messagesWithProfiles = messages.map(m => ({
          ...m,
          sender_profile: profiles?.find(p => p.id === m.sender_id) || undefined,
        }));
        setGroupMessages(messagesWithProfiles);
      }
    } catch (err) {
      console.error('Failed to load messages:', err);
    }
  }, []);

  const getUserGroups = useCallback(async () => {
    if (!user) return [];
    try {
      const { data: memberEntries } = await supabase
        .from('date_group_members')
        .select('group_id')
        .eq('user_id', user.id);

      if (!memberEntries?.length) return [];

      const groupIds = memberEntries.map(m => m.group_id);
      const { data: groups } = await supabase
        .from('date_groups')
        .select('*')
        .in('id', groupIds)
        .order('created_at', { ascending: false });

      return groups || [];
    } catch (err) {
      console.error('Failed to load user groups:', err);
      return [];
    }
  }, [user]);

  const selectVenue = useCallback(async (groupId: string, venueId: string) => {
    try {
      const { error } = await supabase
        .from('date_groups')
        .update({ venue_id: venueId, status: 'venue_selected' })
        .eq('id', groupId);

      if (error) throw error;
      toast.success('Venue ausgewählt!');
    } catch (err) {
      console.error('Failed to select venue:', err);
    }
  }, []);

  return {
    loading,
    currentGroup,
    groupMembers,
    groupMessages,
    createGroup,
    loadGroup,
    respondToInvitation,
    submitPreferences,
    sendGroupMessage,
    loadGroupMessages,
    getUserGroups,
    selectVenue,
  };
};

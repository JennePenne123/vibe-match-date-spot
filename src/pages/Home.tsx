import React from 'react';
import HomeHeader from '@/components/HomeHeader';
import HomeContent from '@/components/HomeContent';
import SkeletonLoader from '@/components/SkeletonLoader';
import ErrorBoundary from '@/components/ErrorBoundary';
import { getUserName } from '@/utils/typeHelpers';
import { safeFirstWord } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useBreakpoint } from '@/hooks/use-mobile';

const Home: React.FC = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { isMobile } = useBreakpoint();

  React.useEffect(() => {
    if (!authLoading && !user) {
      navigate('/?auth=required', { replace: true });
    }
  }, [user, authLoading, navigate]);

  const userInfo = React.useMemo(() => {
    if (!user) return null;
    const displayName = getUserName(user);
    const firstName = safeFirstWord(displayName, 'User');
    return { displayName, firstName };
  }, [user?.id, user?.name, user?.avatar_url]);

  if (authLoading || !user || !userInfo) {
    return (
      <div className="min-h-screen bg-background">
        <div className={isMobile ? 'max-w-md mx-auto' : 'max-w-none px-6'}>
          <SkeletonLoader variant="home-dashboard" />
        </div>
      </div>
    );
  }

  const { displayName, firstName } = userInfo;

  return (
    <div className="min-h-screen bg-background">
      <div className={isMobile ? 'max-w-md mx-auto' : 'max-w-none'}>
        {isMobile && (
          <HomeHeader user={user} displayName={displayName} firstName={firstName} />
        )}
        <ErrorBoundary level="page">
          <HomeContent />
        </ErrorBoundary>
      </div>
    </div>
  );
};

export default Home;

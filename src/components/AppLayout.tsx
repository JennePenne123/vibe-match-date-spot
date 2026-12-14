import React, { lazy, Suspense, useRef, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { AppSidebar } from './AppSidebar'
import { PartnerSidebar } from './PartnerSidebar'
import { AdminSidebar } from './AdminSidebar'
import { MobileBottomNav } from './MobileBottomNav'
import { AdminMobileBottomNav } from './AdminMobileBottomNav'
import { PartnerMobileBottomNav } from './PartnerMobileBottomNav'
import { Footer } from './Footer'
import { AdminHeaderClock } from './AdminHeaderClock'
import { useBreakpoint } from '@/hooks/use-mobile'
import { cn } from '@/lib/utils'
import { Menu, RefreshCw } from 'lucide-react'
import hioutzLogo from '@/assets/hioutz-logo.webp'
import { ThemeToggle } from '@/components/ThemeToggle'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import { Button } from '@/components/ui/button'
import { useTranslation } from 'react-i18next'
import { isHomeConciergeOptedIn } from '@/lib/experienceSettings'
const AIConcierge = lazy(() => import('@/components/AIConcierge'))

// Tab order for directional slide
const NAV_ORDER = ['/home', '/preferences', '/chats', '/profile']


function getNavIndex(path: string) {
  const idx = NAV_ORDER.indexOf(path)
  return idx >= 0 ? idx : -1
}

interface AppLayoutProps {
  children: React.ReactNode
}

export default function AppLayout({ children }: AppLayoutProps) {
  const { isMobile, isDesktop } = useBreakpoint()
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const isPartnerRoute = location.pathname.startsWith('/partner')
  const isAdminRoute = location.pathname.startsWith('/admin')

  // Track previous path for slide direction
  const prevPath = useRef(location.pathname)
  const [slideDirection, setSlideDirection] = useState<'left' | 'right' | null>(null)
  const [isAnimating, setIsAnimating] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const isHomePage = location.pathname === '/' || location.pathname === '/index' || location.pathname === '/home'

  const { enabled: conciergeEnabled } = useFeatureFlag('ai_concierge')
  const concierge = isHomePage && conciergeEnabled && isHomeConciergeOptedIn() ? (
    <Suspense fallback={null}>
      <AIConcierge />
    </Suspense>
  ) : null

  const handleAdminRefresh = async () => {
    if (!isAdminRoute) return
    setIsRefreshing(true)
    await queryClient.invalidateQueries({ predicate: (q) => String(q.queryKey[0] ?? '').startsWith('admin-') })
    setIsRefreshing(false)
  }


  // Determine slide direction on route change
  useEffect(() => {
    if (prevPath.current === location.pathname) return

    const prevIdx = getNavIndex(prevPath.current)
    const currIdx = getNavIndex(location.pathname)

    if (prevIdx >= 0 && currIdx >= 0) {
      setSlideDirection(currIdx > prevIdx ? 'left' : 'right')
      setIsAnimating(true)
      const timer = setTimeout(() => {
        setIsAnimating(false)
        setSlideDirection(null)
      }, 280)
      prevPath.current = location.pathname
      return () => clearTimeout(timer)
    }

    prevPath.current = location.pathname
  }, [location.pathname])

  // Slide animation style (only for route change transitions, no drag)
  const getContentStyle = (): React.CSSProperties => {
    if (isAnimating && slideDirection) {
      return {
        animation: `nav-slide-${slideDirection} 280ms cubic-bezier(0.22, 1, 0.36, 1) forwards`,
      }
    }
    return {}
  }

  if (isMobile) {
    return (
      <div className={cn("min-h-screen w-full bg-background", isAdminRoute ? "overflow-x-hidden pb-20" : "pb-20")}>
        <style>{`
          @keyframes nav-slide-left {
            0% { transform: translateX(18%); opacity: 0.6; }
            100% { transform: translateX(0); opacity: 1; }
          }
          @keyframes nav-slide-right {
            0% { transform: translateX(-18%); opacity: 0.6; }
            100% { transform: translateX(0); opacity: 1; }
          }
        `}</style>

        {/* Partner mobile header */}
        {isPartnerRoute && (
          <header className="sticky top-0 z-40 flex items-center justify-between h-12 px-4 border-b border-border/40 bg-card/90 backdrop-blur-xl">
            <div className="flex items-center gap-2">
              <img src={hioutzLogo} alt="H!Outz" className="h-7 w-auto cursor-pointer" onClick={() => navigate('/home')} />
              <span className="font-semibold text-sm text-foreground">Partner Portal</span>
            </div>
            <ThemeToggle />
          </header>
        )}

        {/* Admin mobile header */}
        {isAdminRoute && (
          <header className="sticky top-0 z-40 flex items-center justify-between h-12 px-4 border-b border-border/40 bg-card/90 backdrop-blur-xl">
            <div className="flex items-center gap-2">
              <img src={hioutzLogo} alt="H!Outz" className="h-7 w-auto cursor-pointer" onClick={() => navigate('/home')} />
              <span className="font-semibold text-sm text-foreground">Admin</span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={handleAdminRefresh}
                disabled={isRefreshing}
                aria-label={t('common.refresh', 'Aktualisieren')}
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              </Button>
              <ThemeToggle />
            </div>
          </header>
        )}

        <main
          id="main-content"
          style={getContentStyle()}
          className={cn("will-change-transform", isAdminRoute && "overflow-x-hidden")}
        >
          {children}
          {!isPartnerRoute && !isAdminRoute && <Footer />}
        </main>

        {isPartnerRoute ? (
          <PartnerMobileBottomNav />
        ) : isAdminRoute ? (
          <AdminMobileBottomNav />
        ) : (
          <>
            <MobileBottomNav />
            {concierge}
          </>
        )}
      </div>
    )
  }

  return (
    <SidebarProvider defaultOpen={isDesktop}>
      <div className="min-h-screen flex w-full bg-background">
        {isAdminRoute ? <AdminSidebar /> : isPartnerRoute ? <PartnerSidebar /> : <AppSidebar />}
        
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header with sidebar trigger */}
          <header className="h-14 flex items-center justify-between border-b border-border/40 bg-card/80 backdrop-blur-lg px-6">
            <div className="flex items-center gap-3">
              <SidebarTrigger className="text-muted-foreground hover:text-foreground hover:bg-white/10 rounded-lg p-2 transition-colors">
                <Menu className="w-5 h-5" />
              </SidebarTrigger>
              <img src={hioutzLogo} alt="H!Outz" className="h-9 w-auto cursor-pointer" onClick={() => navigate('/home')} />
            </div>
            <div className="flex items-center gap-3">
              {isAdminRoute && (
                <>
                  <AdminHeaderClock />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAdminRefresh}
                    disabled={isRefreshing}
                    className="hidden sm:flex items-center gap-1.5"
                  >
                    <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                    {t('common.refresh', 'Aktualisieren')}
                  </Button>
                </>
              )}
              <ThemeToggle />
            </div>
          </header>

          {/* Main content area */}
          <main id="main-content" className="flex-1 overflow-auto">
            <div className={cn(
              "min-h-full",
              isDesktop ? "p-6" : "p-4"
            )}>
              {children}
            </div>
            {!isPartnerRoute && !isAdminRoute && <Footer />}
          </main>
        </div>
        {!isPartnerRoute && !isAdminRoute && concierge}
      </div>
    </SidebarProvider>
  )
}

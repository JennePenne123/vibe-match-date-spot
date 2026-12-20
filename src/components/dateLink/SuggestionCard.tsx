import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin, Sparkles, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getVenueFallbackImage } from '@/utils/venueImageFallback';

export interface SuggestionCardVenue {
  id: string;
  name: string;
  address?: string;
  image?: string;
  cuisine?: string;
  rating?: number;
  score?: number;
}

interface SuggestionCardProps {
  venue: SuggestionCardVenue;
  /** Why this place was picked, already translated. */
  reason: string;
  /** The venue page needs an account. */
  showDetails: boolean;
}

/** One shared suggestion — the same card for date links and group dates. */
const SuggestionCard: React.FC<SuggestionCardProps> = ({ venue, reason, showDetails }) => {
  const { t } = useTranslation();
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
            {showDetails && (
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

export default SuggestionCard;

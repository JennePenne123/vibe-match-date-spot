import React from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { SituationalCategoryId } from '@/lib/situationalCategories';
import { getDateLinkMoodOptions, type DateLinkMood } from '@/lib/dateLink';

interface MoodPickerProps {
  category: SituationalCategoryId;
  value: DateLinkMood;
  onChange: (next: DateLinkMood) => void;
}

const Chip: React.FC<{ selected: boolean; onClick: () => void; children: React.ReactNode }> = ({
  selected, onClick, children,
}) => (
  <button
    type="button"
    aria-pressed={selected}
    onClick={onClick}
    style={{ WebkitTapHighlightColor: 'transparent' }}
    className={cn(
      'min-h-[44px] rounded-full border px-4 py-2 text-sm font-medium transition-all duration-200',
      'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary',
      selected
        ? 'border-primary/50 bg-primary/15 text-primary'
        : 'border-border/60 bg-muted/30 text-foreground hover:border-primary/30',
    )}
  >
    {children}
  </button>
);

/** The short mood questions of a date link — the same for both people. */
const MoodPicker: React.FC<MoodPickerProps> = ({ category, value, onChange }) => {
  const { t } = useTranslation();
  const options = getDateLinkMoodOptions(category);

  const toggle = (field: keyof DateLinkMood, id: string) => {
    const current = value[field];
    onChange({
      ...value,
      [field]: current.includes(id) ? current.filter(x => x !== id) : [...current, id],
    });
  };

  return (
    <div className="space-y-6">
      {options.mainItems.length > 0 && (
        <section aria-labelledby="mood-main" className="space-y-3">
          <h2 id="mood-main" className="text-sm font-semibold text-foreground">
            {t(options.mainTitleKey)}
          </h2>
          <div className="flex flex-wrap gap-2">
            {options.mainItems.map(item => (
              <Chip
                key={item.id}
                selected={value[options.mainField].includes(item.id)}
                onClick={() => toggle(options.mainField, item.id)}
              >
                {t(item.nameKey)}
              </Chip>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="mood-vibe" className="space-y-3">
        <h2 id="mood-vibe" className="text-sm font-semibold text-foreground">
          {t('dateLink.vibeTitle')}
        </h2>
        <div className="flex flex-wrap gap-2">
          {options.vibes.map(vibe => (
            <Chip
              key={vibe.id}
              selected={value.vibes.includes(vibe.id)}
              onClick={() => toggle('vibes', vibe.id)}
            >
              <span aria-hidden className="mr-1.5">{vibe.emoji}</span>
              {t(vibe.nameKey)}
            </Chip>
          ))}
        </div>
      </section>

      <p className="text-xs text-muted-foreground">{t('dateLink.pickHint')}</p>
    </div>
  );
};

export default MoodPicker;

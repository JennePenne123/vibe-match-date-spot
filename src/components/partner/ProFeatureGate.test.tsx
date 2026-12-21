import { describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import ProFeatureGate from './ProFeatureGate';

const Probe = ({ onMount }: { onMount: () => void }) => {
  onMount();
  return <div>Pro-Auswertung</div>;
};

const renderGate = (hasAccess: boolean, onMount: () => void) =>
  renderToString(
    <MemoryRouter>
      <ProFeatureGate featureName="Erweiterte Analytics" hasAccess={hasAccess}>
        <Probe onMount={onMount} />
      </ProFeatureGate>
    </MemoryRouter>,
  );

describe('ProFeatureGate', () => {
  it('does not mount Pro content for partners without Pro, so it loads no data', () => {
    const onMount = vi.fn();
    const html = renderGate(false, onMount);
    expect(onMount).not.toHaveBeenCalled();
    expect(html).not.toContain('Pro-Auswertung');
    expect(html).toContain('Erweiterte Analytics');
  });

  it('shows Pro content to partners with Pro', () => {
    const onMount = vi.fn();
    const html = renderGate(true, onMount);
    expect(onMount).toHaveBeenCalled();
    expect(html).toContain('Pro-Auswertung');
  });
});

// Generated from the plan — the page „mitfahrboerse“: its workings are the hook, its look the block list.
import { DesignedPage, type BlockDrawers } from '@/components/public/DesignedPage';
import { DesignedEntry } from '@/components/public/DesignedEntry';
import { PAGE_BLOCKS } from '@/config/designs';
import { useMitfahrboersePage } from '@/lib/journey/pages/Mitfahrboerse';

// the drawers of the block types this page has — nothing else is loaded with it
const DRAW = { entry: DesignedEntry } as unknown as BlockDrawers;

export default function Mitfahrboerse() {
  return <DesignedPage slug="mitfahrboerse" blocks={PAGE_BLOCKS['mitfahrboerse']} page={useMitfahrboersePage()} draw={DRAW} />;
}

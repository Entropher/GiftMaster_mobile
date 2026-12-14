import { Redirect } from 'expo-router';

// Placeholder for the "Find Gifts" tab. Pressing the tab opens /questionnaire directly
// (see (tabs)/_layout.tsx); this only runs if the tab is reached another way, e.g. a deep link.
export default function FindGiftsTab() {
  return <Redirect href="/questionnaire" />;
}

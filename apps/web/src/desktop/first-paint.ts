// Runs before the page is painted. The build bundles it into one small script.
import { readPreferences } from './storage';
import { applyTheme, isDarkNow, resolveTheme } from './theme';

applyTheme(resolveTheme(readPreferences().theme, isDarkNow()));

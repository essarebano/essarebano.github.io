import { addons } from 'storybook/manager-api';

// The welcome page has nothing to change, so it gets the whole window.
addons.setConfig({
  layoutCustomisations: {
    showPanel: ({ storyId }, usual) =>
      storyId === 'introduction--welcome' ? false : usual,
  },
});

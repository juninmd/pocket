import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// jsdom has no layout, so this guards the rule itself: the menu opens from the first button of the row,
// and anchoring its right edge there pushes 280px of controls off the left side of the window.
it('opens the reader settings to the right of the Aa button', () => {
  const css = readFileSync(join(__dirname, 'index.css'), 'utf8');
  const rule = /\.settings-menu \{([^}]*)\}/.exec(css)![1];
  expect(rule).toMatch(/\bleft: 0;/);
  expect(rule).not.toMatch(/\bright:/);
});

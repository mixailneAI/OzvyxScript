import { Interpreter } from '../../../compiler/index.mjs';
import { OzvyxGameHost } from '../../../libraries/ozvyx-game/runtime/host.mjs';

const status = document.querySelector('#game-status');
const interpreter = new Interpreter({ file: 'main.ozvx' });
const host = new OzvyxGameHost({
  mount: document.querySelector('#game-mount'),
  onError(error) {
    status.textContent = error?.format?.() ?? String(error);
    status.hidden = false;
  }
});

try {
  host.install(interpreter);
  const response = await fetch('./main.ozvx');
  if (!response.ok) throw new Error(`Unable to load main.ozvx (${response.status})`);
  interpreter.run(await response.text());
  status.hidden = true;
  window.addEventListener('pagehide', () => host.dispose(), { once: true });
} catch (error) {
  status.textContent = error?.format?.() ?? String(error);
  status.hidden = false;
}

import { drawPlayerV2 } from '../player-art-v2.js';
import { DEFAULT_APPEARANCE, isPlayerAppearance, PLAYER_OUTFIT_COLORS, PLAYER_STYLES } from '../player-appearance.js';

export function setupPlayerAppearance(onStart) {
  const dialog = document.getElementById('player-appearance-dialog');
  const form = document.getElementById('player-appearance-form');
  const styles = document.getElementById('player-style-options');
  const colors = document.getElementById('player-color-options');
  styles.innerHTML = Object.entries(PLAYER_STYLES).map(([id, label]) => `
    <label class="player-style-choice">
      <input type="radio" name="style" value="${id}" required>
      <span><canvas aria-hidden="true" width="84" height="88"></canvas><span>${label}</span></span>
    </label>`).join('');
  colors.innerHTML = Object.entries(PLAYER_OUTFIT_COLORS).map(([id, { label, shades }]) => `
    <label class="player-color-choice" title="${label}">
      <input type="radio" name="color" value="${id}" aria-label="${label}" required>
      <span aria-hidden="true" style="--outfit-swatch:${shades[2]}"></span>
    </label>`).join('');

  const getSelection = () => ({ style: form.elements.style.value, color: form.elements.color.value });
  function renderPreviews() {
    const { color } = getSelection();
    document.getElementById('selected-outfit-color').textContent = PLAYER_OUTFIT_COLORS[color].label;
    for (const input of styles.querySelectorAll('input')) {
      const canvas = input.nextElementSibling.querySelector('canvas');
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawPlayerV2(ctx, 38, 84, {
        reducedMotion: true, scale: 2, appearance: { style: input.value, color },
      });
    }
  }

  let startOptions;
  form.addEventListener('change', renderPreviews);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (event.submitter?.value === 'cancel') {
      dialog.close();
      return;
    }
    const appearance = getSelection();
    if (!isPlayerAppearance(appearance)) return;
    dialog.close();
    onStart({ ...startOptions, appearance });
  });

  return ({ seed = null, tutorial = null, appearance } = {}) => {
    startOptions = { seed, tutorial };
    const selection = isPlayerAppearance(appearance) ? appearance : DEFAULT_APPEARANCE;
    form.elements.style.value = selection.style;
    form.elements.color.value = selection.color;
    renderPreviews();
    dialog.showModal();
  };
}

// "Hide calories, weight and BMI". Elements with the class `body-number` disappear while it is on (see globals.css).
// The choice is saved in the profile. The browser keeps a copy so the numbers never flash up while loading.
const KEY = 'hide_numbers';

export function applyHideNumbers(on: boolean) {
  localStorage.setItem(KEY, String(on));
  document.documentElement.toggleAttribute('data-hide-numbers', on);
}

export const applySavedHideNumbers = () =>
  document.documentElement.toggleAttribute('data-hide-numbers', localStorage.getItem(KEY) === 'true');

'use strict';
import { load, save } from 'settings';

export function init() {
 const form = $('.personal-navigation-settings');
 load('nodebb-plugin-personal-navigation', form);
 $('#save').on('click', () => {
  save('nodebb-plugin-personal-navigation', form);
 });
}

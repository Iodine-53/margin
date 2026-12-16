import { Asset } from 'expo-asset';

import shoporaHome from '../../assets/seed/shopora-home.jpg';
import type { Note, PersistedState } from '@/types';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * Seeded so a first run looks like a working notebook instead of an empty shell.
 * Every note here is ordinary freelancer material: a bug, a client build, a deploy
 * checklist and a quote.
 */
export function buildSeedNotes(now: number = Date.now()): Note[] {
  const shoporaUri = Asset.fromModule(shoporaHome).uri;

  return [
    {
      id: 'note_seed_picker',
      title: 'Expo ImagePicker — Android permission fix',
      tags: ['expo', 'bug'],
      pinned: true,
      createdAt: now - 2 * DAY,
      updatedAt: now - 2 * HOUR,
      blocks: [
        {
          id: 'b_seed_picker_1',
          kind: 'text',
          text: 'The picker came back cancelled every time on the Redmi. Media library permission was never granted — on Android 13 the picker cannot ask for it by itself, so the request has to happen first.',
        },
        {
          id: 'b_seed_picker_2',
          kind: 'code',
          language: 'typescript',
          code: `const [permission, requestPermission] = ImagePicker.useMediaLibraryPermissions();

export async function pickPhoto() {
  if (!permission?.granted) {
    const next = await requestPermission();
    if (!next.granted) return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.8,
  });

  return result.canceled ? null : result.assets[0];
}`,
        },
        {
          id: 'b_seed_picker_3',
          kind: 'heading',
          text: 'Gotchas',
        },
        {
          id: 'b_seed_picker_4',
          kind: 'checklist',
          items: [
            { id: 'i_seed_picker_1', text: 'mediaTypes is now an array of strings in SDK 58', done: true },
            { id: 'i_seed_picker_2', text: 'MediaTypeOptions.Images is deprecated', done: true },
            { id: 'i_seed_picker_3', text: 'Check the gallery flow on the Redmi again before the demo', done: false },
          ],
        },
      ],
    },
    {
      id: 'note_seed_shopora',
      title: 'Shopora — home page, first pass',
      tags: ['client', 'woocommerce'],
      pinned: false,
      createdAt: now - 3 * DAY,
      updatedAt: now - 6 * HOUR,
      blocks: [
        {
          id: 'b_seed_shopora_1',
          kind: 'text',
          text: 'Sent Ade the desktop cut of the storefront. He wants the mini-cart badge pinned to the sticky header and the hero copy cut to a single line.',
        },
        {
          id: 'b_seed_shopora_2',
          kind: 'image',
          uri: shoporaUri,
          aspectRatio: 1920 / 993,
          name: 'live-home.png',
        },
        {
          id: 'b_seed_shopora_3',
          kind: 'checklist',
          items: [
            { id: 'i_seed_shopora_1', text: 'Cart badge in the sticky header', done: true },
            { id: 'i_seed_shopora_2', text: 'Hero + product shots to webp', done: true },
            { id: 'i_seed_shopora_3', text: 'Test the sales funnel checkout on his phone', done: false },
            { id: 'i_seed_shopora_4', text: 'Send the 50% deposit invoice', done: false },
          ],
        },
      ],
    },
    {
      id: 'note_seed_deploy',
      title: 'Deploy notes — InfinityFree',
      tags: ['wordpress', 'deploy'],
      pinned: false,
      createdAt: now - 4 * DAY,
      updatedAt: now - DAY - 3 * HOUR,
      blocks: [
        {
          id: 'b_seed_deploy_1',
          kind: 'text',
          text: 'Upload the theme zip, then run the search-replace from the SQL tab. The free host blocks outbound SMTP, so test the contact form before telling a client mail works.',
        },
        {
          id: 'b_seed_deploy_2',
          kind: 'code',
          language: 'bash',
          code: `mysqldump -u if0_3411 -p if0_3411_shopora > shopora-backup.sql

# swap the staging host for the live one, then clear caches
wp search-replace 'http://localhost:8000' \\
  'https://shopora.infinityfreeapp.com' --all-tables --precise
wp cache flush`,
        },
        {
          id: 'b_seed_deploy_3',
          kind: 'heading',
          text: 'Before I call it done',
        },
        {
          id: 'b_seed_deploy_4',
          kind: 'checklist',
          items: [
            { id: 'i_seed_deploy_1', text: 'Permalinks re-saved on the live site', done: true },
            { id: 'i_seed_deploy_2', text: 'Contact form picks up the blocked SMTP', done: true },
            { id: 'i_seed_deploy_3', text: 'Images compressed and served from /uploads', done: false },
          ],
        },
      ],
    },
    {
      id: 'note_seed_quote',
      title: 'Quote — HavenCare clinic, five pages',
      tags: ['quote', 'client'],
      pinned: false,
      createdAt: now - 5 * DAY,
      updatedAt: now - 3 * DAY,
      blocks: [
        {
          id: 'b_seed_quote_1',
          kind: 'text',
          text: 'Five pages, a booking form and a WhatsApp button. Two weeks, ₦380,000, half up front. Send it Friday after the call so he has the weekend to think.',
        },
        {
          id: 'b_seed_quote_2',
          kind: 'code',
          language: 'php',
          code: `<?php
// child theme: load the clinic styles after the parent
add_action('wp_enqueue_scripts', function (): void {
    wp_enqueue_style(
        'havencare',
        get_stylesheet_directory_uri() . '/assets/havencare.css',
        ['parent-style'],
        '1.2.0'
    );
});`,
        },
      ],
    },
  ];
}

export function buildSeedState(now: number = Date.now()): PersistedState {
  return {
    version: 1,
    notes: buildSeedNotes(now),
    settings: { theme: 'paper' },
  };
}

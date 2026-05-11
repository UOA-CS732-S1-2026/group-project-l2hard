import { describe, expect, it } from 'vitest';
import { execute } from '../../../src/services/agent/actions/answerOpeningHours.action.js';
import { ACTION_TYPES } from '../../../src/services/agent/actions/actionTypes.js';

const buildRestaurant = (index, overrides = {}) => ({
  _id: `restaurant-${index}`,
  name: `Open Place ${index}`,
  cuisineTypes: ['japanese'],
  location: {
    distanceFromCampus: 0.2 + index * 0.1,
    googleMapsUrl: `https://maps.example/${index}`,
  },
  openingStatus: {
    isOpenNow: true,
    status: 'open',
    checkedAtLocalTime: '18:00',
    open: '10:00',
    close: '22:00',
    closesAt: '22:00',
    minutesUntilClose: 240,
  },
  ...overrides,
});

describe('answerOpeningHours action', () => {
  it('keeps pure opening-hours replies short', async () => {
    const result = await execute(
      {
        now: new Date('2026-05-11T06:00:00.000Z'),
        timezone: 'Pacific/Auckland',
        dataset: {
          availableRestaurants: Array.from({ length: 5 }, (_, index) =>
            buildRestaurant(index + 1, {
              openingHours: [{ day: 'Mon', open: '10:00', close: '22:00' }],
            })
          ),
        },
      },
      { actionType: ACTION_TYPES.ANSWER_OPENING_HOURS, query: { openingHoursIntent: true } }
    );

    const openRows = result.response.reply_text.split('\n').filter((line) => line.startsWith('- Open Place'));

    expect(openRows).toHaveLength(3);
    expect(result.response.reply_text).toMatch(/more open options not shown/i);
  });

  it('does not fallback to unrelated restaurants for specific opening filters', async () => {
    const result = await execute(
      { dataset: { availableRestaurants: [buildRestaurant(1, { name: 'Subway', cuisineTypes: ['western'] })] } },
      { actionType: ACTION_TYPES.ANSWER_OPENING_HOURS, query: { openingHoursIntent: true, cuisines: ['japanese'] } }
    );

    expect(result.response.recommendations).toEqual([]);
    expect(result.response.reply_text).toMatch(/could not find a matching restaurant/i);
    expect(result.response.reply_text).not.toMatch(/Subway/);
  });

  it('recomputes status from the request time instead of stale dataset status', async () => {
    const result = await execute(
      {
        now: new Date('2026-05-11T10:30:00.000Z'),
        timezone: 'Pacific/Auckland',
        dataset: {
          availableRestaurants: [
            buildRestaurant(1, {
              name: 'Stale Cafe',
              openingHours: [{ day: 'Mon', open: '09:00', close: '20:00' }],
              openingStatus: {
                isOpenNow: true,
                status: 'open',
                checkedAtLocalTime: '12:00',
                open: '09:00',
                close: '20:00',
                closesAt: '20:00',
                minutesUntilClose: 480,
              },
            }),
          ],
        },
      },
      { actionType: ACTION_TYPES.ANSWER_OPENING_HOURS, query: { openingHoursIntent: true, raw: 'which stores are closed now' } }
    );

    expect(result.response.reply_text).toMatch(/Closed now:/);
    expect(result.response.reply_text).toMatch(/Stale Cafe: closed now/);
    expect(result.actionMeta.closedRestaurantIds).toEqual(['restaurant-1']);
  });

  it('prioritizes closed rows for closed-now questions', async () => {
    const result = await execute(
      {
        now: new Date('2026-05-10T22:00:00.000Z'),
        timezone: 'Pacific/Auckland',
        dataset: {
          availableRestaurants: [
            buildRestaurant(1, {
              name: 'Open Cafe',
              openingHours: [{ day: 'Mon', open: '09:00', close: '20:00' }],
            }),
            buildRestaurant(2, {
              name: 'Closed Cafe',
              openingHours: [{ day: 'Mon', open: '09:00', close: '10:00' }],
            }),
          ],
        },
      },
      { actionType: ACTION_TYPES.ANSWER_OPENING_HOURS, query: { openingHoursIntent: true, raw: 'which shops are closed now' } }
    );

    const lines = result.response.reply_text.split('\n');
    expect(lines).toContain('Closed now:');
    expect(result.response.reply_text).not.toMatch(/Safe to go now/);
    expect(result.response.reply_text).toMatch(/Closed Cafe: closed now/);
  });
});

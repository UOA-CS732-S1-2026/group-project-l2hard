import { describe, expect, it } from 'vitest';
import { parseQuery } from '../../../src/services/rag/queryParser.service.js';

describe('query parser slot robustness', () => {
  it('parses seafood with rice as food composition, not drink combo', () => {
    const query = parseQuery('i want seafood with rice under 20');

    expect(query.proteins).toContain('seafood');
    expect(query.requestedFoods).toContain('rice');
    expect(query.budget).toBe(20);
    expect(query.isComboRequest).toBe(false);
    expect(query.requestedDrinks).toHaveLength(0);
  });

  it('parses rice with bubble tea as combo', () => {
    const query = parseQuery('rice with bubble tea under 20');

    expect(query.requestedFoods).toContain('rice');
    expect(query.requestedDrinks).toContain('bubble_tea');
    expect(query.isComboRequest).toBe(true);
  });

  it('parses chicken noodle soup without losing nearby intent', () => {
    const query = parseQuery('chicken noodle soup near me');

    expect(query.proteins).toContain('chicken');
    expect(query.requestedFoods).toEqual(expect.arrayContaining(['noodles', 'soup']));
    expect(query.wantsNearby).toBe(true);
  });

  it('parses no pork as a negative protein rather than a positive protein', () => {
    const query = parseQuery('no pork noodle soup');

    expect(query.excludedProteins).toContain('pork');
    expect(query.proteins).not.toContain('pork');
    expect(query.requestedFoods).toEqual(expect.arrayContaining(['noodles', 'soup']));
  });

  it('parses milk tea as a drink request', () => {
    const query = parseQuery('milk tea under 10');

    expect(query.requestedDrinks).toContain('bubble_tea');
    expect(query.budget).toBe(10);
    expect(query.isDrinkOnlyRequest).toBe(true);
  });

  it('parses pork belly with lemonade as a complete combo without repeating pork', () => {
    const query = parseQuery('I want to eat pork belly and drink lemonade, I have 20 dollars');

    expect(query.proteins).toContain('pork');
    expect(query.requestedProteinTerms).toContain('pork belly');
    expect(query.requestedDrinks).toContain('lemonade');
    expect(query.requestedDrinkTerms).toContain('lemonade');
    expect(query.requestedFoods).not.toContain('pork');
    expect(query.budget).toBe(20);
    expect(query.isComboRequest).toBe(true);
    expect(query.needsDrinkTypeForCombo).toBe(false);
    expect(query.shouldClarify).toBe(false);
  });

  it('normalizes common food and command typos before slot parsing', () => {
    const query = parseQuery('reccomend chiken noodls under 15');

    expect(query.keywords).toContain('chicken');
    expect(query.proteins).toContain('chicken');
    expect(query.requestedFoods).toContain('noodles');
    expect(query.budget).toBe(15);
    expect(query.shouldClarify).toBe(false);
  });

  it('normalizes noisy drink and dietary wording', () => {
    const query = parseQuery('vegitarian lunch with bubletea under 20');

    expect(query.modifiers).toContain('vegetarian');
    expect(query.requestedDrinks).toContain('bubble_tea');
    expect(query.budget).toBe(20);
    expect(query.isComboRequest).toBe(true);
  });

  it('normalizes compact drink typos', () => {
    const query = parseQuery('cofee or lemontea near by');

    expect(query.requestedDrinks).toEqual(expect.arrayContaining(['coffee', 'tea']));
    expect(query.wantsNearby).toBe(true);
  });

});

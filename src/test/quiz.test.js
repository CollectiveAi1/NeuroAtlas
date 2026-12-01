import { describe, expect, it } from 'vitest';
import { QUIZ_QUESTIONS, QUIZ_XP_PER_CORRECT } from '../data/quiz.js';

describe('quiz bank', () => {
  it('has a healthy number of uniquely identified questions', () => {
    expect(QUIZ_QUESTIONS.length).toBeGreaterThanOrEqual(12);
    expect(new Set(QUIZ_QUESTIONS.map((q) => q.id)).size).toBe(QUIZ_QUESTIONS.length);
    expect(QUIZ_XP_PER_CORRECT).toBeGreaterThan(0);
  });

  it.each(QUIZ_QUESTIONS.map((q) => [q.id, q]))('%s is well formed', (_id, question) => {
    expect(question.q.endsWith('?')).toBe(true);
    expect(question.options).toHaveLength(4);
    expect(new Set(question.options).size).toBe(4);
    expect(question.answer).toBeGreaterThanOrEqual(0);
    expect(question.answer).toBeLessThan(question.options.length);
    expect(question.explain.length).toBeGreaterThan(30);
    expect(['easy', 'medium', 'hard']).toContain(question.difficulty);
  });

  it('does not always put the answer in the same slot', () => {
    const slots = new Set(QUIZ_QUESTIONS.map((q) => q.answer));
    expect(slots.size).toBeGreaterThanOrEqual(3);
  });
});

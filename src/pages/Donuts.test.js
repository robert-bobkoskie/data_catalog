import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import Donuts from './Donuts';

describe('coffee deliveries', () => {
  let container;
  let root;
  let animations;
  let media;
  let originalMatchMedia;
  let originalAnimate;
  let originalObserver;
  let originalActEnvironment;

  beforeEach(() => {
    jest.useFakeTimers();
    originalMatchMedia = window.matchMedia;
    originalAnimate = HTMLElement.prototype.animate;
    originalObserver = global.ResizeObserver;
    originalActEnvironment = global.IS_REACT_ACT_ENVIRONMENT;
    global.IS_REACT_ACT_ENVIRONMENT = true;
    media = { matches: false, addEventListener: jest.fn(), removeEventListener: jest.fn() };
    window.matchMedia = jest.fn(() => media);
    global.ResizeObserver = class { observe() {} disconnect() {} };
    animations = [];
    HTMLElement.prototype.animate = jest.fn(() => {
      const animation = { onfinish: null, cancel: jest.fn() };
      animation.finish = jest.fn(() => animation.onfinish?.());
      animations.push(animation);
      return animation;
    });
    jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
      if (this.classList.contains('donuts-pot-position')) return { left: 20, top: 20, width: 120, height: 160 };
      return { left: 220, top: 320, width: 112, height: 112 };
    });
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.restoreAllMocks();
    window.matchMedia = originalMatchMedia;
    HTMLElement.prototype.animate = originalAnimate;
    global.ResizeObserver = originalObserver;
    global.IS_REACT_ACT_ENVIRONMENT = originalActEnvironment;
    jest.useRealTimers();
  });

  const mount = () => act(() => {
    const mountPage = root.render.bind(root);
    mountPage(<Donuts />);
  });
  const clap = count => act(() => {
    for (let index = 0; index < count; index += 1) container.querySelector('.donuts-clap').click();
  });
  const cups = () => [...container.querySelectorAll('[data-cup-id]')];

  test('rapid claps reserve distinct slots and complete independently', () => {
    mount();
    expect(document.activeElement).toBe(container.querySelector('.donuts-clap'));
    clap(8);
    expect(new Set(cups().map(cup => cup.dataset.cupId)).size).toBe(8);
    expect(container.querySelector('.donuts-count').textContent).toBe('0 served8 in flight');
    expect(animations).toHaveLength(8);
    act(() => animations[3].finish());
    expect(container.querySelector('.donuts-count').textContent).toBe('1 served7 in flight');
    act(() => animations.forEach(animation => animation.finish()));
    expect(container.querySelector('.donuts-count').textContent).toBe('8 served0 in flight');
    expect(cups().every(cup => cup.classList.contains('is-served'))).toBe(true);
  });

  test('flight begins at the pot and ends at the reserved cell without replacing its image', () => {
    mount();
    clap(1);
    const image = cups()[0].querySelector('img');
    const frames = HTMLElement.prototype.animate.mock.calls[0][0];
    expect(frames[0].transform).toContain('translate(-196px, -276px)');
    expect(frames[frames.length - 1].transform).toBe('translate(0, 0) scale(1) rotate(0)');
    act(() => animations[0].finish());
    expect(cups()[0].querySelector('img')).toBe(image);
  });

  test('undo and clear cancel pending deliveries without adding cups or reusing IDs', () => {
    mount();
    clap(3);
    act(() => container.querySelector('[aria-label="Undo last cup"]').click());
    expect(cups().map(cup => cup.dataset.cupId)).toEqual(['1', '2']);
    expect(animations[2].cancel).toHaveBeenCalled();
    expect(animations[2].onfinish).toBeNull();
    act(() => container.querySelector('[aria-label="Clear tray"]').click());
    act(() => {
      animations.forEach(animation => animation.finish());
      jest.runAllTimers();
    });
    expect(cups()).toHaveLength(0);
    expect(container.querySelector('[aria-label="Clear tray"]').disabled).toBe(true);
    clap(1);
    expect(cups()[0].dataset.cupId).toBe('4');
  });

  test('resize settles deliveries into their current grid slots', () => {
    mount();
    clap(2);
    act(() => window.dispatchEvent(new Event('resize')));
    expect(cups().every(cup => cup.classList.contains('is-served'))).toBe(true);
    expect(container.querySelector('.donuts-count').textContent).toBe('2 served0 in flight');
  });

  test('reduced motion skips flight and replaces the animated pot', () => {
    media.matches = true;
    mount();
    clap(2);
    expect(animations).toHaveLength(0);
    expect(container.querySelector('.donuts-coffee-pot')).toBeNull();
    expect(container.querySelector('.donuts-static-pot')).not.toBeNull();
    expect(container.querySelector('.donuts-count').textContent).toBe('2 served0 in flight');
  });

  test('changing to reduced motion settles an existing delivery', () => {
    mount();
    clap(1);
    act(() => media.addEventListener.mock.calls[0][1]({ matches: true }));
    expect(animations[0].cancel).toHaveBeenCalled();
    expect(container.querySelector('.donuts-count').textContent).toBe('1 served0 in flight');
  });

  test('content clicks deliver once and missing animation support falls back to immediate delivery', () => {
    HTMLElement.prototype.animate = undefined;
    mount();
    act(() => container.querySelector('.donuts-donut-image').click());
    clap(1);
    expect(cups()).toHaveLength(2);
    expect(container.querySelector('.donuts-count').textContent).toBe('2 served0 in flight');
  });

  test('unmount cancels flights and the clap timer', () => {
    mount();
    clap(2);
    act(() => {
      const mountPage = root.render.bind(root);
      mountPage(null);
    });
    expect(animations.every(animation => animation.onfinish === null && animation.cancel.mock.calls.length > 0)).toBe(true);
    expect(jest.getTimerCount()).toBe(0);
    expect(media.removeEventListener).toHaveBeenCalled();
  });
});
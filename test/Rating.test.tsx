import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Rating } from '../src/components/interactive/Rating';
import { ThemeProvider } from '../src/components/theme/ThemeProvider';

const renderWithTheme = (ui: React.ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

describe('Rating Component', () => {
  it('renders the correct number of stars', () => {
    const { container } = renderWithTheme(<Rating max={5} />);
    const stars = container.querySelectorAll('.rating-component__star');
    expect(stars).toHaveLength(5);
  });

  it('renders 3 stars when max is 3', () => {
    const { container } = renderWithTheme(<Rating max={3} />);
    expect(container.querySelectorAll('.rating-component__star')).toHaveLength(3);
  });

  it('fills stars based on value', () => {
    const { container } = renderWithTheme(<Rating value={3} max={5} />);
    const filled = container.querySelectorAll('.rating-component__star--filled');
    expect(filled).toHaveLength(3);
  });

  it('calls onChange when a star is clicked', () => {
    const onChange = jest.fn();
    const { container } = renderWithTheme(<Rating onChange={onChange} max={5} />);
    const stars = container.querySelectorAll('.rating-component__star-wrapper');
    fireEvent.click(stars[2]); // click 3rd star → value 3
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it('initializes from defaultValue', () => {
    const { container } = renderWithTheme(<Rating defaultValue={4} max={5} />);
    const filled = container.querySelectorAll('.rating-component__star--filled');
    expect(filled).toHaveLength(4);
  });

  it('does not call onChange when readonly', () => {
    const onChange = jest.fn();
    const { container } = renderWithTheme(<Rating readonly onChange={onChange} max={5} />);
    const stars = container.querySelectorAll('.rating-component__star-wrapper');
    fireEvent.click(stars[2]);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('does not call onChange when disabled', () => {
    const onChange = jest.fn();
    const { container } = renderWithTheme(<Rating disabled onChange={onChange} max={5} />);
    const stars = container.querySelectorAll('.rating-component__star-wrapper');
    fireEvent.click(stars[2]);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('renders role="slider" with aria attributes', () => {
    renderWithTheme(<Rating value={3} max={5} ariaLabel="Product rating" />);
    const slider = screen.getByRole('slider');
    expect(slider).toHaveAttribute('aria-valuenow', '3');
    expect(slider).toHaveAttribute('aria-valuemin', '0');
    expect(slider).toHaveAttribute('aria-valuemax', '5');
  });

  it('increases value on ArrowRight', () => {
    const onChange = jest.fn();
    renderWithTheme(<Rating value={2} max={5} onChange={onChange} />);
    const slider = screen.getByRole('slider');
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it('decreases value on ArrowLeft', () => {
    const onChange = jest.fn();
    renderWithTheme(<Rating value={3} max={5} onChange={onChange} />);
    const slider = screen.getByRole('slider');
    fireEvent.keyDown(slider, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('does not exceed max on ArrowRight', () => {
    const onChange = jest.fn();
    renderWithTheme(<Rating value={5} max={5} onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith(5);
  });

  it('does not go below 0 on ArrowLeft', () => {
    const onChange = jest.fn();
    renderWithTheme(<Rating value={0} max={5} onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenCalledWith(0);
  });
});

describe('Rating — half-star interactions', () => {
  // jsdom returns zero-sized rects by default; mock a real rect so the
  // left/right half detection in handleMouseMove is exercised meaningfully.
  const mockRect = (el: HTMLElement, rect: Partial<DOMRect>) => {
    el.getBoundingClientRect = jest.fn(() =>
      Object.assign(
        {
          width: 0,
          height: 0,
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          x: 0,
          y: 0,
          toJSON() {},
        },
        rect,
      ),
    ) as typeof el.getBoundingClientRect;
  };

  it('hovers a half-star on the left half (sets hoverValue to starIndex - 0.5)', () => {
    const { container } = renderWithTheme(<Rating allowHalf max={5} defaultValue={0} />);
    const stars = container.querySelectorAll('.rating-component__star-wrapper');
    const third = stars[2] as HTMLElement; // starIndex 3
    mockRect(third, { left: 0, width: 100 });
    fireEvent.mouseMove(third, { clientX: 40 }); // 40 < 50 → left half
    // hoverValue = 3 - 0.5 = 2.5 → 2 filled + 1 half
    expect(container.querySelectorAll('.rating-component__star--filled')).toHaveLength(2);
    expect(container.querySelectorAll('.rating-component__star--half')).toHaveLength(1);
  });

  it('hovers a full star on the right half (sets hoverValue to starIndex)', () => {
    const { container } = renderWithTheme(<Rating allowHalf max={5} defaultValue={0} />);
    const stars = container.querySelectorAll('.rating-component__star-wrapper');
    const third = stars[2] as HTMLElement;
    mockRect(third, { left: 0, width: 100 });
    fireEvent.mouseMove(third, { clientX: 60 }); // 60 >= 50 → right half
    // hoverValue = 3 → 3 filled, no halves
    expect(container.querySelectorAll('.rating-component__star--filled')).toHaveLength(3);
    expect(container.querySelectorAll('.rating-component__star--half')).toHaveLength(0);
  });

  it('clears hover on mouseLeave', () => {
    const { container } = renderWithTheme(<Rating allowHalf max={5} defaultValue={0} />);
    const stars = container.querySelectorAll('.rating-component__star-wrapper');
    const third = stars[2] as HTMLElement;
    mockRect(third, { left: 0, width: 100 });
    fireEvent.mouseMove(third, { clientX: 40 });
    expect(container.querySelectorAll('.rating-component__star--filled')).toHaveLength(2);
    fireEvent.mouseLeave(screen.getByRole('slider'));
    expect(container.querySelectorAll('.rating-component__star--filled')).toHaveLength(0);
    expect(container.querySelectorAll('.rating-component__star--half')).toHaveLength(0);
  });

  it('does not hover when allowHalf is false', () => {
    const { container } = renderWithTheme(<Rating max={5} defaultValue={0} />);
    const stars = container.querySelectorAll('.rating-component__star-wrapper');
    fireEvent.mouseMove(stars[2] as HTMLElement, { clientX: 40 });
    expect(container.querySelectorAll('.rating-component__star--filled')).toHaveLength(0);
  });

  it('does not hover when readonly', () => {
    const { container } = renderWithTheme(<Rating allowHalf readonly max={5} defaultValue={0} />);
    const stars = container.querySelectorAll('.rating-component__star-wrapper');
    fireEvent.mouseMove(stars[2] as HTMLElement, { clientX: 40 });
    expect(container.querySelectorAll('.rating-component__star--filled')).toHaveLength(0);
  });

  it('clicks a half-hovered star toggles to the half value', () => {
    const onChange = jest.fn();
    const { container } = renderWithTheme(
      <Rating allowHalf max={5} defaultValue={0} onChange={onChange} />,
    );
    const stars = container.querySelectorAll('.rating-component__star-wrapper');
    const third = stars[2] as HTMLElement;
    mockRect(third, { left: 0, width: 100 });
    fireEvent.mouseMove(third, { clientX: 40 }); // displayValue → 2.5
    fireEvent.click(third); // displayValue(2.5) === starIndex(3) - 0.5 → handleClick(2.5)
    expect(onChange).toHaveBeenCalledWith(2.5);
  });

  it('clicks a star without half-hover yields the full value under allowHalf', () => {
    const onChange = jest.fn();
    const { container } = renderWithTheme(
      <Rating allowHalf max={5} defaultValue={0} onChange={onChange} />,
    );
    const stars = container.querySelectorAll('.rating-component__star-wrapper');
    fireEvent.click(stars[2]); // no hover → displayValue 0 !== 2.5 → handleClick(3)
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it('renders half-stars for a fractional value', () => {
    const { container } = renderWithTheme(<Rating value={2.5} allowHalf max={5} />);
    expect(container.querySelectorAll('.rating-component__star--filled')).toHaveLength(2);
    expect(container.querySelectorAll('.rating-component__star--half')).toHaveLength(1);
  });
});

describe('Rating — keyboard on stars & arrows', () => {
  it('Enter on a star wrapper selects it', () => {
    const onChange = jest.fn();
    const { container } = renderWithTheme(<Rating max={5} onChange={onChange} />);
    const stars = container.querySelectorAll('.rating-component__star-wrapper');
    fireEvent.keyDown(stars[2], { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it('Space on a star wrapper selects it', () => {
    const onChange = jest.fn();
    const { container } = renderWithTheme(<Rating max={5} onChange={onChange} />);
    const stars = container.querySelectorAll('.rating-component__star-wrapper');
    fireEvent.keyDown(stars[2], { key: ' ' });
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it('Enter on a star is ignored when readonly', () => {
    const onChange = jest.fn();
    const { container } = renderWithTheme(<Rating readonly max={5} onChange={onChange} />);
    const stars = container.querySelectorAll('.rating-component__star-wrapper');
    fireEvent.keyDown(stars[2], { key: 'Enter' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('increases value on ArrowUp', () => {
    const onChange = jest.fn();
    renderWithTheme(<Rating value={2} max={5} onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowUp' });
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it('decreases value on ArrowDown', () => {
    const onChange = jest.fn();
    renderWithTheme(<Rating value={2} max={5} onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowDown' });
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it('ArrowUp steps by 0.5 when allowHalf', () => {
    const onChange = jest.fn();
    renderWithTheme(<Rating value={2} max={5} allowHalf onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowUp' });
    expect(onChange).toHaveBeenCalledWith(2.5);
  });

  it('ArrowDown steps by 0.5 when allowHalf', () => {
    const onChange = jest.fn();
    renderWithTheme(<Rating value={2} max={5} allowHalf onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowDown' });
    expect(onChange).toHaveBeenCalledWith(1.5);
  });

  it('ArrowRight is ignored when readonly', () => {
    const onChange = jest.fn();
    renderWithTheme(<Rating value={2} max={5} readonly onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('ArrowLeft is ignored when disabled', () => {
    const onChange = jest.fn();
    renderWithTheme(<Rating value={2} max={5} disabled onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowLeft' });
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('Rating — props & a11y', () => {
  it('applies custom color and inactiveColor as CSS custom properties', () => {
    renderWithTheme(<Rating color="#ff0055" inactiveColor="#cccccc" max={5} />);
    const el = screen.getByRole('slider') as HTMLElement;
    expect(el.style.getPropertyValue('--rating-custom-accent')).toBe('#ff0055');
    expect(el.style.getPropertyValue('--rating-custom-inactive')).toBe('#cccccc');
  });

  it('renders the provided id', () => {
    renderWithTheme(<Rating id="my-rating" max={5} />);
    expect(screen.getByRole('slider')).toHaveAttribute('id', 'my-rating');
  });

  it('merges a custom className', () => {
    renderWithTheme(<Rating className="my-extra" max={5} />);
    expect(screen.getByRole('slider').classList.contains('my-extra')).toBe(true);
  });

  it('sets aria-label from ariaLabel', () => {
    renderWithTheme(<Rating ariaLabel="Product rating" max={5} />);
    expect(screen.getByRole('slider')).toHaveAttribute('aria-label', 'Product rating');
  });

  it('is not focusable when readonly (tabindex -1)', () => {
    renderWithTheme(<Rating readonly max={5} />);
    expect(screen.getByRole('slider')).toHaveAttribute('tabindex', '-1');
  });

  it('is not focusable when disabled (tabindex -1)', () => {
    renderWithTheme(<Rating disabled max={5} />);
    expect(screen.getByRole('slider')).toHaveAttribute('tabindex', '-1');
  });

  it('is focusable when interactive (tabindex 0)', () => {
    renderWithTheme(<Rating max={5} />);
    expect(screen.getByRole('slider')).toHaveAttribute('tabindex', '0');
  });

  it('marks aria-readonly when readonly', () => {
    renderWithTheme(<Rating readonly max={5} />);
    expect(screen.getByRole('slider')).toHaveAttribute('aria-readonly', 'true');
  });

  it('marks aria-disabled when disabled', () => {
    renderWithTheme(<Rating disabled max={5} />);
    expect(screen.getByRole('slider')).toHaveAttribute('aria-disabled', 'true');
  });
});

describe('Rating — uncontrolled state & edge branches', () => {
  it('increases internal value on ArrowRight when uncontrolled', () => {
    const { container } = renderWithTheme(<Rating defaultValue={2} max={5} />);
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' });
    expect(container.querySelectorAll('.rating-component__star--filled')).toHaveLength(3);
  });

  it('decreases internal value on ArrowLeft when uncontrolled', () => {
    const { container } = renderWithTheme(<Rating defaultValue={2} max={5} />);
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowLeft' });
    expect(container.querySelectorAll('.rating-component__star--filled')).toHaveLength(1);
  });

  it('applies a consumer style prop', () => {
    renderWithTheme(<Rating style={{ marginTop: '10px' }} max={5} />);
    expect((screen.getByRole('slider') as HTMLElement).style.marginTop).toBe('10px');
  });

  it('Enter on a star under allowHalf (no hover) selects the full value', () => {
    const onChange = jest.fn();
    const { container } = renderWithTheme(<Rating allowHalf max={5} onChange={onChange} />);
    fireEvent.keyDown(container.querySelectorAll('.rating-component__star-wrapper')[2], {
      key: 'Enter',
    });
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it('Enter on a half-hovered star under allowHalf selects the half value', () => {
    const onChange = jest.fn();
    const { container } = renderWithTheme(
      <Rating allowHalf max={5} defaultValue={0} onChange={onChange} />,
    );
    const third = container.querySelectorAll('.rating-component__star-wrapper')[2] as HTMLElement;
    third.getBoundingClientRect = jest.fn(() =>
      Object.assign(
        {
          width: 0,
          height: 0,
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          x: 0,
          y: 0,
          toJSON() {},
        },
        { left: 0, width: 100 },
      ),
    ) as typeof third.getBoundingClientRect;
    fireEvent.mouseMove(third, { clientX: 40 }); // displayValue → 2.5
    fireEvent.keyDown(third, { key: 'Enter' }); // arg = 3 - 0.5 = 2.5
    expect(onChange).toHaveBeenCalledWith(2.5);
  });
});

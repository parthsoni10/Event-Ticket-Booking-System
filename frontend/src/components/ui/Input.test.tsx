import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Input, Select, Textarea } from '@/components/ui/Input';

describe('Input', () => {
  it('renders with label', () => {
    render(<Input label="Email" placeholder="Enter email" />);
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter email')).toBeInTheDocument();
  });

  it('renders error message', () => {
    render(<Input label="Email" error="Invalid email" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email');
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
  });

  it('renders helper text', () => {
    render(<Input label="Password" helperText="Must be 8+ characters" />);
    expect(screen.getByText('Must be 8+ characters')).toBeInTheDocument();
  });

  it('does not show helper text when error exists', () => {
    render(<Input label="Password" error="Invalid" helperText="Must be 8+ characters" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid');
    expect(screen.queryByText('Must be 8+ characters')).not.toBeInTheDocument();
  });

  it('calls onChange handler', () => {
    const handleChange = vi.fn();
    render(<Input label="Name" onChange={handleChange} />);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'John' } });
    expect(handleChange).toHaveBeenCalled();
  });

  it('applies custom className', () => {
    render(<Input label="Test" className="custom-input" />);
    expect(screen.getByLabelText('Test')).toHaveClass('custom-input');
  });

  it('generates id from label when not provided', () => {
    render(<Input label="Email Address" />);
    expect(screen.getByLabelText('Email Address')).toHaveAttribute('id', 'email-address');
  });

  it('uses provided id', () => {
    render(<Input label="Email" id="custom-id" />);
    expect(screen.getByLabelText('Email')).toHaveAttribute('id', 'custom-id');
  });
});

describe('Textarea', () => {
  it('renders with label', () => {
    render(<Textarea label="Description" placeholder="Enter description" />);
    expect(screen.getByLabelText('Description')).toBeInTheDocument();
  });

  it('renders error message', () => {
    render(<Textarea label="Description" error="Required" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Required');
  });

  it('calls onChange handler', () => {
    const handleChange = vi.fn();
    render(<Textarea label="Description" onChange={handleChange} />);
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Test description' } });
    expect(handleChange).toHaveBeenCalled();
  });
});

describe('Select', () => {
  const options = [
    { value: 'opt1', label: 'Option 1' },
    { value: 'opt2', label: 'Option 2' },
  ];

  it('renders with label and options', () => {
    render(<Select label="Category" options={options} />);
    expect(screen.getByLabelText('Category')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Option 1' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Option 2' })).toBeInTheDocument();
  });

  it('renders error message', () => {
    render(<Select label="Category" options={options} error="Required" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Required');
  });

  it('calls onChange handler', () => {
    const handleChange = vi.fn();
    render(<Select label="Category" options={options} onChange={handleChange} />);
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'opt2' } });
    expect(handleChange).toHaveBeenCalled();
  });

  it('applies custom className', () => {
    render(<Select label="Category" options={options} className="custom-select" />);
    expect(screen.getByLabelText('Category')).toHaveClass('custom-select');
  });
});
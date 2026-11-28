import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { SearchInput } from './SearchInput';

function ControlledSearch() {
  const [value, setValue] = useState('');
  return <SearchInput value={value} onChange={setValue} />;
}

describe('SearchInput', () => {
  it('toggles clear button based on value and restores focus to input after clearing', async () => {
    const user = userEvent.setup();
    render(<ControlledSearch />);

    const input = screen.getByRole('searchbox', { name: 'ស្វែងរកតាមឈ្មោះម្ហូប' });
    expect(input).toHaveAttribute('enterkeyhint', 'search');
    expect(screen.queryByRole('button', { name: 'សម្អាតការស្វែងរក' })).not.toBeInTheDocument();

    await user.type(input, 'តុងយ៉ាំ');
    expect(input).toHaveValue('តុងយ៉ាំ');

    const clearButton = screen.getByRole('button', { name: 'សម្អាតការស្វែងរក' });
    await user.click(clearButton);

    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'សម្អាតការស្វែងរក' })).not.toBeInTheDocument();
  });
});

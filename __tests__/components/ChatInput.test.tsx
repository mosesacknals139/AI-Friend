/**
 * Tests for ChatInput component
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChatInput } from '@/components/chat/ChatInput';

describe('ChatInput Component', () => {
    it('should render textarea and send button', () => {
        const mockOnSend = jest.fn();
        render(<ChatInput onSend={mockOnSend} />);

        expect(screen.getByPlaceholderText(/message/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /send message/i })).toBeInTheDocument();
    });

    it('should auto-focus textarea on mount', () => {
        const mockOnSend = jest.fn();
        render(<ChatInput onSend={mockOnSend} />);

        const textarea = screen.getByPlaceholderText(/message/i);
        expect(textarea).toHaveFocus();
    });

    it('should disable send button when textarea is empty', () => {
        const mockOnSend = jest.fn();
        render(<ChatInput onSend={mockOnSend} />);

        const sendButton = screen.getByRole('button', { name: /send message/i });
        expect(sendButton).toBeDisabled();
    });

    it('should enable send button when text is entered', async () => {
        const user = userEvent.setup();
        const mockOnSend = jest.fn();
        render(<ChatInput onSend={mockOnSend} />);

        const textarea = screen.getByPlaceholderText(/message/i);
        await user.type(textarea, 'Hello');

        const sendButton = screen.getByRole('button', { name: /send message/i });
        expect(sendButton).not.toBeDisabled();
    });

    it('should call onSend with trimmed message when send button is clicked', async () => {
        const user = userEvent.setup();
        const mockOnSend = jest.fn();
        render(<ChatInput onSend={mockOnSend} />);

        const textarea = screen.getByPlaceholderText(/message/i);
        await user.type(textarea, '  Hello World  ');

        const sendButton = screen.getByRole('button', { name: /send message/i });
        await user.click(sendButton);

        expect(mockOnSend).toHaveBeenCalledWith('Hello World');
    });

    it('should clear textarea after sending message', async () => {
        const user = userEvent.setup();
        const mockOnSend = jest.fn();
        render(<ChatInput onSend={mockOnSend} />);

        const textarea = screen.getByPlaceholderText(/message/i) as HTMLTextAreaElement;
        await user.type(textarea, 'Hello');

        const sendButton = screen.getByRole('button', { name: /send message/i });
        await user.click(sendButton);

        expect(textarea.value).toBe('');
    });

    it('should send message on Enter key press', async () => {
        const user = userEvent.setup();
        const mockOnSend = jest.fn();
        render(<ChatInput onSend={mockOnSend} />);

        const textarea = screen.getByPlaceholderText(/message/i);
        await user.type(textarea, 'Hello{Enter}');

        expect(mockOnSend).toHaveBeenCalledWith('Hello');
    });

    it('should not send message on Shift+Enter', async () => {
        const user = userEvent.setup();
        const mockOnSend = jest.fn();
        render(<ChatInput onSend={mockOnSend} />);

        const textarea = screen.getByPlaceholderText(/message/i);
        await user.type(textarea, 'Hello{Shift>}{Enter}{/Shift}');

        expect(mockOnSend).not.toHaveBeenCalled();
    });

    it('should disable input when disabled prop is true', () => {
        const mockOnSend = jest.fn();
        render(<ChatInput onSend={mockOnSend} disabled={true} />);

        const textarea = screen.getByPlaceholderText(/message/i);
        const sendButton = screen.getByRole('button', { name: /send message/i });

        expect(textarea).toBeDisabled();
        expect(sendButton).toBeDisabled();
    });

    it('should not send message when disabled', async () => {
        const user = userEvent.setup();
        const mockOnSend = jest.fn();
        render(<ChatInput onSend={mockOnSend} disabled={true} />);

        const textarea = screen.getByPlaceholderText(/message/i);

        // Try to type (should not work because it's disabled)
        await user.type(textarea, 'Hello');

        expect(mockOnSend).not.toHaveBeenCalled();
    });

    it('should enforce max message length of 2000 characters', async () => {
        const user = userEvent.setup();
        const mockOnSend = jest.fn();
        render(<ChatInput onSend={mockOnSend} />);

        const textarea = screen.getByPlaceholderText(/message/i) as HTMLTextAreaElement;
        // Create 2000 chars
        const exactLimit = 'a'.repeat(2000);

        // Paste is much faster than typing 2000 chars
        await user.paste(exactLimit);

        expect(textarea.value.length).toBe(2000);

        // Try to add one more
        await user.type(textarea, 'a');
        expect(textarea.value.length).toBe(2000);
    });

    it('should show character count warning when under 100 characters remaining', async () => {
        const user = userEvent.setup();
        const mockOnSend = jest.fn();
        render(<ChatInput onSend={mockOnSend} />);

        const textarea = screen.getByPlaceholderText(/message/i);
        const message = 'a'.repeat(1950);

        await user.paste(message);

        expect(screen.getByText(/50 characters remaining/i)).toBeInTheDocument();
    });

    it('should show stop button when isGenerating is true', () => {
        const mockOnSend = jest.fn();
        const mockOnStop = jest.fn();
        render(<ChatInput onSend={mockOnSend} onStop={mockOnStop} isGenerating={true} />);

        expect(screen.getByRole('button', { name: /stop generation/i })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /send message/i })).not.toBeInTheDocument();
    });

    it('should call onStop when stop button is clicked', async () => {
        const user = userEvent.setup();
        const mockOnSend = jest.fn();
        const mockOnStop = jest.fn();
        render(<ChatInput onSend={mockOnSend} onStop={mockOnStop} isGenerating={true} />);

        const stopButton = screen.getByRole('button', { name: /stop generation/i });
        await user.click(stopButton);

        expect(mockOnStop).toHaveBeenCalled();
    });
});

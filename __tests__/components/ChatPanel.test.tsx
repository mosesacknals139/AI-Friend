/**
 * Tests for ChatPanel component
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChatPanel } from '@/components/chat/ChatPanel';

// Mock react-markdown
jest.mock('react-markdown', () => (props: any) => {
    return <>{props.children}</>;
});

// Mock fetch
global.fetch = jest.fn();

describe('ChatPanel Component', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        localStorage.clear();
    });

    it('should render empty state when no messages', () => {
        render(<ChatPanel conversationId={null} initialMessages={[]} />);
        expect(screen.getByText(/start a conversation/i)).toBeInTheDocument();
    });

    it('should render initial messages', () => {
        const messages = [
            { id: '1', role: 'user', content: 'Hello' },
            { id: '2', role: 'assistant', content: 'Hi there!' },
        ];
        render(<ChatPanel conversationId={null} initialMessages={messages} />);

        expect(screen.getByText('Hello')).toBeInTheDocument();
        expect(screen.getByText('Hi there!')).toBeInTheDocument();
    });

    it('should persist messages to localStorage', async () => {
        const user = userEvent.setup();

        // Mock successful chat response
        const mockReader = {
            read: jest.fn()
                .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode('Test response') })
                .mockResolvedValueOnce({ done: true }),
        };

        (global.fetch as jest.Mock).mockResolvedValue({
            ok: true,
            body: { getReader: () => mockReader },
            headers: { get: () => 'conv-123' },
        });

        render(<ChatPanel conversationId={null} initialMessages={[]} />);

        const textarea = screen.getByPlaceholderText(/message/i);
        await user.type(textarea, 'Test message');

        const sendButton = screen.getByRole('button', { name: /send message/i });
        await user.click(sendButton);

        await waitFor(() => {
            const stored = localStorage.getItem('ai-friend-messages');
            expect(stored).toBeTruthy();
        });
    });

    it('should disable input while loading', async () => {
        const user = userEvent.setup();

        // Mock slow response
        const mockReader = {
            read: jest.fn()
                .mockImplementation(() => new Promise(resolve =>
                    setTimeout(() => resolve({ done: true }), 1000)
                )),
        };

        (global.fetch as jest.Mock).mockResolvedValue({
            ok: true,
            body: { getReader: () => mockReader },
            headers: { get: () => 'conv-123' },
        });

        render(<ChatPanel conversationId={null} initialMessages={[]} />);

        const textarea = screen.getByPlaceholderText(/message/i);
        await user.type(textarea, 'Test');

        const sendButton = screen.getByRole('button', { name: /send message/i });
        await user.click(sendButton);

        // Input should be disabled
        expect(textarea).toBeDisabled();
    });

    it('should show stop button when generating', async () => {
        const user = userEvent.setup();

        // Mock slow response
        const mockReader = {
            read: jest.fn()
                .mockImplementation(() => new Promise(resolve =>
                    setTimeout(() => resolve({ done: false, value: new TextEncoder().encode('chunk') }), 100)
                )),
        };

        (global.fetch as jest.Mock).mockResolvedValue({
            ok: true,
            body: { getReader: () => mockReader },
            headers: { get: () => 'conv-123' },
        });

        render(<ChatPanel conversationId={null} initialMessages={[]} />);

        const textarea = screen.getByPlaceholderText(/message/i);
        await user.type(textarea, 'Test');

        const sendButton = screen.getByRole('button', { name: /send message/i });
        await user.click(sendButton);

        await waitFor(() => {
            expect(screen.getByRole('button', { name: /stop generation/i })).toBeInTheDocument();
        });
    });

    it('should handle network errors gracefully', async () => {
        const user = userEvent.setup();

        (global.fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

        render(<ChatPanel conversationId={null} initialMessages={[]} />);

        const textarea = screen.getByPlaceholderText(/message/i);
        await user.type(textarea, 'Test');

        const sendButton = screen.getByRole('button', { name: /send message/i });
        await user.click(sendButton);

        await waitFor(() => {
            expect(screen.getByRole('alert')).toHaveTextContent(/network error/i);
        });
    });

    it('should prevent empty message sends', async () => {
        const user = userEvent.setup();

        render(<ChatPanel conversationId={null} initialMessages={[]} />);

        const textarea = screen.getByPlaceholderText(/message/i);
        await user.type(textarea, '   ');

        const sendButton = screen.getByRole('button', { name: /send message/i });
        expect(sendButton).toBeDisabled();
    });

    it('should rate limit double clicks', async () => {
        const user = userEvent.setup();

        const mockReader = {
            read: jest.fn().mockResolvedValue({ done: true }),
        };

        (global.fetch as jest.Mock).mockResolvedValue({
            ok: true,
            body: { getReader: () => mockReader },
            headers: { get: () => 'conv-123' },
        });

        render(<ChatPanel conversationId={null} initialMessages={[]} />);

        const textarea = screen.getByPlaceholderText(/message/i);
        await user.type(textarea, 'Test');

        const sendButton = screen.getByRole('button', { name: /send message/i });

        // Click twice rapidly
        await user.click(sendButton);
        await user.click(sendButton);

        // Should only call fetch once
        expect(global.fetch).toHaveBeenCalledTimes(1);
    });
});

/**
 * Tests for MessageList component
 */

import { render, screen } from '@testing-library/react';
import { MessageList } from '@/components/chat/MessageList';

// Mock react-markdown as it is ESM only and fails in Jest
jest.mock('react-markdown', () => (props: any) => {
    return <>{props.children}</>;
});

describe('MessageList Component', () => {
    const mockMessages = [
        {
            id: '1',
            role: 'user',
            content: 'Hello, how are you?',
            created_at: '2024-01-01T00:00:00Z',
        },
        {
            id: '2',
            role: 'assistant',
            content: 'I am doing well, thank you!',
            created_at: '2024-01-01T00:00:01Z',
        },
    ];

    it('should render all messages', () => {
        render(<MessageList messages={mockMessages} streamingContent={null} />);

        expect(screen.getByText('Hello, how are you?')).toBeInTheDocument();
        expect(screen.getByText('I am doing well, thank you!')).toBeInTheDocument();
    });

    it('should show empty state when no messages', () => {
        render(<MessageList messages={[]} streamingContent={null} />);

        expect(screen.getByText(/start a conversation/i)).toBeInTheDocument();
    });

    it('should not show empty state when streaming content exists', () => {
        render(<MessageList messages={[]} streamingContent="Typing..." />);

        expect(screen.queryByText(/start a conversation/i)).not.toBeInTheDocument();
        expect(screen.getByText('Typing...')).toBeInTheDocument();
    });

    it('should apply correct styling to user messages', () => {
        render(<MessageList messages={mockMessages} streamingContent={null} />);

        const userMessage = screen.getByTestId('message-bubble-user');
        expect(userMessage).toHaveClass('bg-zinc-900', 'text-white');
    });

    it('should apply correct styling to assistant messages', () => {
        render(<MessageList messages={mockMessages} streamingContent={null} />);

        const assistantMessage = screen.getByTestId('message-bubble-assistant');
        expect(assistantMessage).toHaveClass('bg-zinc-100', 'text-zinc-800');
    });

    it('should render streaming content when provided', () => {
        render(
            <MessageList
                messages={mockMessages}
                streamingContent="This is streaming..."
            />
        );

        expect(screen.getByText('This is streaming...')).toBeInTheDocument();
    });

    it('should show loading indicator with streaming content', () => {
        const { container } = render(
            <MessageList
                messages={mockMessages}
                streamingContent="Streaming..."
            />
        );

        // Check for the pulse animation indicator
        const pulseIndicator = container.querySelector('.animate-pulse');
        expect(pulseIndicator).toBeInTheDocument();
    });

    it('should not show streaming content when null', () => {
        const { container } = render(
            <MessageList messages={mockMessages} streamingContent={null} />
        );

        const pulseIndicator = container.querySelector('.animate-pulse');
        expect(pulseIndicator).not.toBeInTheDocument();
    });

    it('should render markdown for assistant messages', () => {
        const messagesWithMarkdown = [
            {
                id: '1',
                role: 'assistant',
                content: '**Bold text** and *italic text*',
                created_at: '2024-01-01T00:00:00Z',
            },
        ];

        const { container } = render(
            <MessageList messages={messagesWithMarkdown} streamingContent={null} />
        );

        // ReactMarkdown should render the markdown
        expect(container.querySelector('.prose')).toBeInTheDocument();
    });

    it('should render plain text for user messages', () => {
        const userMessages = [
            {
                id: '1',
                role: 'user',
                content: '**This should not be bold**',
                created_at: '2024-01-01T00:00:00Z',
            },
        ];

        const { container } = render(
            <MessageList messages={userMessages} streamingContent={null} />
        );

        // User messages should not use markdown
        expect(container.querySelector('.prose')).not.toBeInTheDocument();
        expect(screen.getByText('**This should not be bold**')).toBeInTheDocument();
    });
});

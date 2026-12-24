-- Restructure chat_messages table to store conversation history per session
-- Drop the existing chat_messages table and recreate with new structure

DROP TABLE IF EXISTS chat_messages;

-- Create new chat_messages table structure
CREATE TABLE chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  chat_session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  conversation_history JSONB NOT NULL DEFAULT '[]',
  last_message_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  message_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_chat_messages_session_id ON chat_messages(chat_session_id);
CREATE INDEX idx_chat_messages_last_message_at ON chat_messages(last_message_at);
CREATE INDEX idx_chat_messages_updated_at ON chat_messages(updated_at);

-- Ensure one conversation history per session
CREATE UNIQUE INDEX idx_chat_messages_unique_session ON chat_messages(chat_session_id);

-- Create updated_at trigger
CREATE TRIGGER update_chat_messages_updated_at 
    BEFORE UPDATE ON chat_messages 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- RLS policies for chat_messages
CREATE POLICY "Users can view messages from their chat sessions" ON chat_messages
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM chat_sessions 
            WHERE chat_sessions.id = chat_messages.chat_session_id 
            AND chat_sessions.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert messages to their chat sessions" ON chat_messages
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM chat_sessions 
            WHERE chat_sessions.id = chat_messages.chat_session_id 
            AND chat_sessions.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update messages in their chat sessions" ON chat_messages
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM chat_sessions 
            WHERE chat_sessions.id = chat_messages.chat_session_id 
            AND chat_sessions.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete messages from their chat sessions" ON chat_messages
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM chat_sessions 
            WHERE chat_sessions.id = chat_messages.chat_session_id 
            AND chat_sessions.user_id = auth.uid()
        )
    );

-- Add helpful comments
COMMENT ON TABLE chat_messages IS 'Conversation history stored as JSON array per session for scalability';
COMMENT ON COLUMN chat_messages.conversation_history IS 'Array of message objects with role, content, timestamp, and metadata';
COMMENT ON COLUMN chat_messages.message_count IS 'Total number of messages in the conversation';
COMMENT ON COLUMN chat_messages.last_message_at IS 'Timestamp of the most recent message in the conversation'; 
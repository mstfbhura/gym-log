import {useEffect, useRef, useState} from 'react';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Markdown} from '@astryxdesign/core/Markdown';
import {Button} from '@astryxdesign/core/Button';
import {Token} from '@astryxdesign/core/Token';
import {Banner} from '@astryxdesign/core/Banner';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {ChatComposer, ChatLayout, ChatMessage, ChatMessageBubble, ChatMessageList} from '@astryxdesign/core/Chat';
import {coachData} from '../lib/logic';
import {useStore} from '../lib/store';
import {clearAsk, go, useUI} from '../lib/ui';
import {aiErrorText, askCoachAI, useAI} from '../lib/ai';
import {CQ} from '../lib/coach';


const HELLO = "Hi, I'm your FITCORE coach. I can see your training, food and body data. Ask me anything, or pick a question below.";

export default function Coach() {
  const {S, update, updateWithUndo, toast} = useStore();
  const ai = useAI();
  const {ask} = useUI();
  const [draft, setDraft] = useState('');
  const [reply, setReply] = useState<string | null>(null);
  const abort = useRef(false);

  const send = async (raw: string) => {
    const q = raw.trim().slice(0, 1000);
    if (!q || reply !== null) return;
    if (ai.state !== 'ready') {
      toast(ai.state === 'needs-code' ? 'Enter the AI access code in Goals and settings.' : 'The coach is not connected right now.');
      return;
    }
    setDraft('');
    abort.current = false;
    update(D => {
      D.CO.push({r: 'u', t: q});
    });
    setReply('');
    // History: the last 12 messages, starting with a question.
    let hist = [...S.CO, {r: 'u' as const, t: q}].slice(-12);
    while (hist.length && hist[0].r !== 'u') hist = hist.slice(1);
    try {
      const text = await askCoachAI(
        hist.map(c => ({role: c.r === 'u' ? 'user' : 'assistant', content: c.t})),
        coachData(S),
        t => !abort.current && setReply(t),
      );
      update(D => {
        D.CO.push({r: 'a', t: String(text).slice(0, 4000)});
        D.CO = D.CO.slice(-24);
      });
    } catch (e) {
      update(D => {
        D.CO.pop();
      });
      setDraft(q);
      toast(aiErrorText(e, 'Something went wrong. Try again.'));
    }
    setReply(null);
  };

  // A question asked from another page.
  useEffect(() => {
    if (ask && ai.state === 'ready') {
      clearAsk();
      send(ask.q);
    } else if (ask && ai.state !== 'checking') {
      clearAsk();
      setDraft(ask.q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask, ai.state]);

  const msgs = S.CO.length ? S.CO : [{r: 'a' as const, t: HELLO}];

  return (
    <VStack gap={4}>
      <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
        <Heading level={1} type="display-3">Coach</Heading>
        {S.CO.length > 0 && (
          <Button
            size="sm"
            variant="ghost"
            label="Clear chat"
            isDisabled={reply !== null}
            onClick={() =>
              updateWithUndo(D => {
                D.CO = [];
              }, 'Chat cleared')
            }
          />
        )}
      </HStack>

      {ai.state === 'off' && (
        <Banner
          status="info"
          collapsible={false}
          title="The coach is not connected"
          description="The coach runs on the FITCORE AI service, which is not reachable right now. Your data is safe; try again later."
        />
      )}
      {ai.state === 'needs-code' && (
        <Banner
          status="info"
          collapsible={false}
          title="The coach needs an access code"
          description="Enter it once in Goals and settings."
          endContent={<Button size="sm" label="Open settings" onClick={() => go('goals')} />}
        />
      )}

      <Card padding={0}>
        <VStack height="min(70dvh, 720px)">
        <ChatLayout
          composer={
            <ChatComposer
              value={draft}
              onChange={setDraft}
              onSubmit={send}
              placeholder="Ask about training, food or recovery"
              isDisabled={ai.state !== 'ready'}
              isStopShown={reply !== null}
              onStop={() => (abort.current = true)}
              drawer={
                reply === null ? (
                  <HStack gap={1} wrap="wrap">
                    {(S.CO.length ? CQ.slice(0, 2) : CQ).map(q => (
                      <Token key={q} label={q} size="sm" onClick={() => send(q)} isDisabled={ai.state !== 'ready'} />
                    ))}
                  </HStack>
                ) : undefined
              }
            />
          }>
          <ChatMessageList isStreaming={reply !== null}>
            {msgs.map((m, i) => (
              <ChatMessage key={i} sender={m.r === 'u' ? 'user' : 'assistant'}>
                <ChatMessageBubble variant={m.r === 'u' ? 'filled' : 'ghost'}>
                  {m.r === 'u' ? (
                    <Text display="block" textWrap="pretty">
                      {m.t}
                    </Text>
                  ) : (
                    <Markdown density="compact">{m.t}</Markdown>
                  )}
                </ChatMessageBubble>
              </ChatMessage>
            ))}
            {reply !== null && (
              <ChatMessage sender="assistant">
                <ChatMessageBubble variant="ghost">
                  {reply ? (
                    <Markdown density="compact" isStreaming>
                      {reply}
                    </Markdown>
                  ) : (
                    <Text color="secondary">Thinking…</Text>
                  )}
                </ChatMessageBubble>
              </ChatMessage>
            )}
          </ChatMessageList>
        </ChatLayout>
        </VStack>
      </Card>
      <Text type="supporting" color="secondary">
        General guidance, not medical advice. For pain, injury or health conditions, see a qualified professional.
      </Text>
    </VStack>
  );
}

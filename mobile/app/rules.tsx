import { View } from 'react-native';
import { Empty, Screen, Section, Txt } from '@/components/ui';
import { useResource } from '@/hooks/useResource';
import api from '@/services/api/client';
import type { Rule } from '@/types';

export default function RulesScreen() {
  const { data, loading, error, reload } = useResource(async () => (await api.get<Rule[]>('/policies')).data);
  return <Screen title="Quy định cộng đồng" loading={loading} error={error} onRefresh={() => void reload()}>
    {data?.length === 0 && <Empty icon="rules" title="Chưa có quy định">Quản trị viên chưa đăng quy định nào.</Empty>}
    {data?.map(rule => <Section key={rule.id} title={rule.title}><RuleText content={rule.content} /></Section>)}
  </Screen>;
}

/** Quy định viết bằng chữ thường; dòng đầu dạng "1.2. Tên điều" thành tiêu đề của điều đó. */
function RuleText({ content }: { content: string }) {
  return <>{content.replace(/\r\n/g, '\n').split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => {
    const clause = paragraph.match(/^(\d+\.\d+\. [^\n]+)\n([\s\S]+)$/);
    return clause ? <View key={index}><Txt kind="strong">{clause[1]}</Txt><Txt>{clause[2]}</Txt></View> : <Txt key={index}>{paragraph}</Txt>;
  })}</>;
}

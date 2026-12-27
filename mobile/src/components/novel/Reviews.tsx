import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Composer } from '@/components/discussion/Composer';
import { Invitation } from '@/components/discussion/Invitation';
import { Message } from '@/components/discussion/Message';
import { Button, Icon, List, Section, Txt, usePalette } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import api from '@/services/api/client';
import type { Novel, Review } from '@/types';

const scale = [1, 2, 3, 4, 5];
const GOLD = '#c68a1d';

interface ReviewsProps { novel: Novel; reviews: Review[]; completed: number; nextChapter: number; onPosted: () => Promise<unknown> }

export function Reviews({ novel, reviews, completed, nextChapter, onPosted }: ReviewsProps) {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const palette = usePalette();
  const [stars, setStars] = useState(5);
  const [shown, setShown] = useState(5);
  // Máy chủ cũng đòi đúng điều kiện này trước khi nhận đánh giá.
  const required = novel.type === 'oneshot' ? 1 : 3;
  const mine = user && reviews.some(review => review.user_id === user.id);
  const send = async (text: string) => {
    await api.post(`/reviews/${novel.id}`, { stars, text });
    showToast('Đã gửi đánh giá.');
    await onPosted();
    void refreshUser().catch(() => {});
  };
  return <Section title="Đánh giá">
    {!user ? <Invitation action="viết đánh giá" /> : mine ? <Txt muted>Bạn đã đánh giá truyện này.</Txt>
      : completed < required ? <View style={{ gap: 8, alignItems: 'flex-start' }}><Txt muted>{`Đọc xong ít nhất ${required} chương để gửi đánh giá. Bạn đã đọc xong ${completed} chương.`}</Txt>
        <Button title={completed ? 'Đọc tiếp' : 'Đọc chương đầu'} onPress={() => router.push(`/reader/${novel.id}/${nextChapter}`)} /></View>
      : <View style={{ gap: 8 }}>
        <View accessibilityRole="radiogroup" accessibilityLabel="Số sao" style={styles.row}>{scale.map(value => <Pressable key={value} accessibilityRole="radio" accessibilityLabel={`${value} sao`} accessibilityState={{ checked: value === stars }} aria-checked={value === stars} onPress={() => setStars(value)} style={styles.star}>
          <Icon name="star" size={26} filled={value <= stars} color={value <= stars ? GOLD : palette.muted} /></Pressable>)}</View>
        <Composer label="Nhận xét của bạn" submit="Gửi đánh giá" minLength={15} onSubmit={send} />
      </View>}
    {!reviews.length && <Txt muted>Chưa có đánh giá nào.</Txt>}
    <List>{reviews.slice(0, shown).map(review => <Message key={review.id} username={review.username} name={review.displayname} seed={review.avatarSeed} time={review.created_at}
      extra={<View accessible accessibilityLabel={`${review.stars} trên 5 sao`} style={styles.row}>{scale.map(value => <Icon key={value} name="star" size={14} filled={value <= review.stars} color={value <= review.stars ? GOLD : palette.muted} />)}</View>}>{review.text}</Message>)}</List>
    {reviews.length > shown && <Button title="Xem thêm đánh giá" onPress={() => setShown(value => value + 10)} />}
  </Section>;
}

const styles = StyleSheet.create({ row: { flexDirection: 'row' }, star: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' } });

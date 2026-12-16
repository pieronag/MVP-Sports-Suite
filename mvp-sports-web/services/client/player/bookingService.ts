import { cached, invalidate } from '@/services/client/player/cache';
import { syncBookingSlots } from '@/services/client/apiClient';
import { collection, query, where, getDocs, Timestamp, doc, getDoc, updateDoc, setDoc, type DocumentData, type QueryDocumentSnapshot } from 'firebase/firestore';
import { db, auth } from '@/services/client/firebase';

export interface Booking {
    id?: string;
    tenantId: string;
    tenantName?: string;
    courtId: string;
    courtName?: string;
    sport?: string;
    clientName: string;
    clientPhone?: string;
    date: Timestamp;
    startTime: string;
    endTime?: string;
    totalPrice: number;
    originalPrice?: number;
    couponCode?: string;
    discountApplied?: number;
    status: 'pending' | 'confirmed' | 'cancelled' | 'active' | 'completed' | 'past' | 'no-show';
    paymentStatus: 'paid' | 'pending' | 'partial' | 'no-show' | 'refunded' | 'refund_failed';
    paymentMethod?: string;
    source: 'mobile_app' | 'manual_dashboard' | 'web_app';
    userId: string;
    createdBy?: string;
    createdAt?: Timestamp;
    checkIn?: boolean;
    checkInTime?: Timestamp;
    checkOut?: boolean;
    checkOutTime?: Timestamp;
    rating?: number;
    feedback?: string;
    teamId?: string;
    cancelledBy?: string;
    noShow?: boolean;
    notes?: string;
}

export const bookingService = {
    /** Horas ya tomadas de una cancha ese día (proyección pública court_slots; sin leer el recinto). */
    async getTakenTimes(courtId: string, dateStr: string): Promise<string[]> {
        // Sin catch: si no se puede leer, la pantalla debe mostrar el error y no horas libres
        const snap = await getDoc(doc(db, 'court_slots', `${courtId}_${dateStr}`));
        return Object.keys((snap.data() as { taken?: Record<string, unknown> } | undefined)?.taken || {});
    },

    async createBooking(bookingData: Booking): Promise<string> {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let bookingId = '';
        for (let i = 0; i < 6; i++) bookingId += chars.charAt(Math.floor(Math.random() * chars.length));
        const cleanData: DocumentData = { ...bookingData, source: 'web_app' as const, createdAt: Timestamp.now() };
        Object.keys(cleanData).forEach(key => cleanData[key] === undefined && delete cleanData[key]);
        const docRef = doc(db, 'bookings', bookingId);
        await setDoc(docRef, cleanData);
        invalidate('bookings:');
        await syncBookingSlots(bookingId);
        return bookingId;
    },

    async getBooking(bookingId: string): Promise<Booking | null> {
        const ref = doc(db, 'bookings', bookingId);
        const snap = await getDoc(ref);
        if (!snap.exists()) return null;
        return { id: snap.id, ...snap.data() } as Booking;
    },

    async updateBooking(bookingId: string, data: Partial<Booking>): Promise<void> {
        const ref = doc(db, 'bookings', bookingId);
        const cleanData: DocumentData = { ...data };
        Object.keys(cleanData).forEach(key => cleanData[key] === undefined && delete cleanData[key]);
        await updateDoc(ref, cleanData);
        invalidate('bookings:');
        await syncBookingSlots(bookingId);
    },

    // Una reserva cancelada deja de buscar jugadores en Partidos
    async closeMatchmakingFor(bookingId: string) {
        const uid = auth.currentUser?.uid;
        if (uid) {
            const pubs = await getDocs(query(collection(db, 'matchmaking'), where('userId', '==', uid), where('bookingId', '==', bookingId), where('status', '==', 'active')));
            await Promise.all(pubs.docs.map((d) => updateDoc(d.ref, { status: 'closed' })));
        }
    },

    async getUserBookings(userId: string): Promise<Booking[]> {
        return cached(`bookings:${userId}`, 60_000, () => bookingService._loadUserBookings(userId));
    },

    async _loadUserBookings(userId: string): Promise<Booking[]> {
        const bookingsRef = collection(db, 'bookings');
        const qByUser = query(bookingsRef, where('userId', '==', userId));
        const qByCreator = query(bookingsRef, where('createdBy', '==', userId));
        // Sin .catch: si una lectura falla, la pantalla debe mostrar el error. Antes devolvía [] y la caché
        // guardaba "no tienes reservas" por un minuto (y con una de las dos consultas caída faltaba la mitad).
        const [snapUser, snapCreator] = await Promise.all([getDocs(qByUser), getDocs(qByCreator)]);
        const allDocsMap = new Map<string, QueryDocumentSnapshot<DocumentData>>();
        [...snapUser.docs, ...snapCreator.docs].forEach(d => { if (!allDocsMap.has(d.id)) allDocsMap.set(d.id, d); });
        return Array.from(allDocsMap.values()).map(d => ({ id: d.id, ...d.data() } as Booking));
    },

    // Salida del partido (las reglas solo la permiten si el recinto registró el ingreso)
    async checkOut(bookingId: string) {
        const ref = doc(db, 'bookings', bookingId);
        await updateDoc(ref, { checkOut: true, checkOutTime: Timestamp.now(), status: 'completed' });
        invalidate('bookings:');
        await syncBookingSlots(bookingId);
    },

    async checkUserHasCashNoShow(userId: string): Promise<boolean> {
        const bookingsRef = collection(db, 'bookings');
        const q = query(bookingsRef, where('userId', '==', userId));
        const snap = await getDocs(q);
        for (const docSnap of snap.docs) {
            const b = docSnap.data();
            const isNoShow = b.status === 'no-show' || b.paymentStatus === 'no-show' || b.noShow === true;
            const isCash = b.paymentMethod === 'cash' || b.paymentMethod === 'venue';
            if (isNoShow && isCash) return true;
        }
        return false;
    }
};

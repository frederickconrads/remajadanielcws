export type Role = 'guest' | 'newcomer' | 'member' | 'team' | 'admin' | 'mentor'

export const ROLES: { key: Role; label: string; color: string }[] = [
  { key: 'guest', label: 'Guest', color: '#78716C' },
  { key: 'newcomer', label: 'Pendatang Baru', color: '#F59E0B' },
  { key: 'member', label: 'Remaja Daniel', color: '#10B981' },
  { key: 'team', label: 'Tim Pelayanan', color: '#2563EB' },
  { key: 'admin', label: 'Pengurus Remda', color: '#F97316' },
  { key: 'mentor', label: 'Kakak Remda', color: '#E11D48' },
]
export const roleMeta = (r: Role) => ROLES.find((x) => x.key === r)!

export const DISCIPLES = [
  'Petrus', 'Andreas', 'Yakobus', 'Yohanes', 'Filipus', 'Bartolomeus',
  'Tomas', 'Matius', 'Yakobus Alfeus', 'Tadeus', 'Simon', 'Matias',
]
export const AVATAR_COLORS = ['#F97316', '#2563EB', '#10B981', '#F59E0B', '#E11D48', '#0D9488', '#EA580C', '#1D4ED8', '#059669', '#D97706', '#BE123C', '#0F766E']

export type Verse = { ref: string; id: string; en: string }
export const VERSES: Verse[] = [
  { ref: 'Yeremia 29:11', id: 'Sebab Aku ini mengetahui rancangan-rancangan apa yang ada pada-Ku mengenai kamu, demikianlah firman TUHAN, yaitu rancangan damai sejahtera dan bukan rancangan kecelakaan, untuk memberikan kepadamu hari depan yang penuh harapan.', en: 'For I know the plans I have for you, declares the LORD, plans to prosper you and not to harm you, plans to give you hope and a future.' },
  { ref: 'Filipi 4:13', id: 'Segala perkara dapat kutanggung di dalam Dia yang memberi kekuatan kepadaku.', en: 'I can do all this through him who gives me strength.' },
  { ref: 'Mazmur 23:1', id: 'TUHAN adalah gembalaku, takkan kekurangan aku.', en: 'The LORD is my shepherd, I lack nothing.' },
  { ref: 'Amsal 3:5-6', id: 'Percayalah kepada TUHAN dengan segenap hatimu, dan janganlah bersandar kepada pengertianmu sendiri. Akuilah Dia dalam segala lakumu, maka Ia akan meluruskan jalanmu.', en: 'Trust in the LORD with all your heart and lean not on your own understanding; in all your ways submit to him, and he will make your paths straight.' },
  { ref: 'Yosua 1:9', id: 'Bukankah telah Kuperintahkan kepadamu: kuatkan dan teguhkanlah hatimu? Janganlah kecut dan tawar hati, sebab TUHAN, Allahmu, menyertai engkau, ke manapun engkau pergi.', en: 'Have I not commanded you? Be strong and courageous. Do not be afraid; do not be discouraged, for the LORD your God will be with you wherever you go.' },
  { ref: '1 Timotius 4:12', id: 'Jangan seorangpun menganggap engkau rendah karena engkau muda. Jadilah teladan bagi orang-orang percaya dalam perkataan, tingkah laku, kasih, kesetiaan dan kesucianmu.', en: 'Do not let anyone look down on you because you are young, but set an example for the believers in speech, in conduct, in love, in faith and in purity.' },
  { ref: 'Yohanes 3:16', id: 'Karena begitu besar kasih Allah akan dunia ini, sehingga Ia telah mengaruniakan Anak-Nya yang tunggal, supaya setiap orang yang percaya kepada-Nya tidak binasa, melainkan beroleh hidup yang kekal.', en: 'For God so loved the world that he gave his one and only Son, that whoever believes in him shall not perish but have eternal life.' },
  { ref: 'Matius 11:28', id: 'Marilah kepada-Ku, semua yang letih lesu dan berbeban berat, Aku akan memberi kelegaan kepadamu.', en: 'Come to me, all you who are weary and burdened, and I will give you rest.' },
]

export const DEVOTIONALS = [
  { title: 'Berani Muda, Berani Setia', ref: 'Daniel 1:8', titleEn: 'Young and Faithful', id: 'Daniel masih remaja ketika dibawa ke Babel. Semua orang di sekelilingnya makan dan hidup dengan cara yang berbeda, tetapi Daniel berketetapan hati untuk tidak menajiskan dirinya. Keberanian untuk setia sering dimulai dari keputusan kecil: apa yang kita tonton, kata yang kita ucapkan, dan teman yang kita ikuti.\n\nHari ini, pilih satu keputusan kecil untuk tetap setia kepada Tuhan, bahkan jika tidak ada yang melihat.', en: 'Daniel was a teenager when he was taken to Babylon. Everyone around him lived differently, yet he resolved not to defile himself. Courage to stay faithful often begins with small decisions: what we watch, what we say, and who we follow.\n\nToday, choose one small decision to stay faithful to God, even when nobody is watching.' },
  { title: 'Doa yang Tidak Pernah Sia-sia', ref: 'Daniel 6:11', titleEn: 'Prayer is Never Wasted', id: 'Meski tahu larangan raja, Daniel tetap berdoa tiga kali sehari di kamarnya. Doa baginya bukan kewajiban, melainkan napas hidup. Tuhan mendengar setiap doa, termasuk yang kita bisikkan di tengah ujian sekolah atau malam yang sulit tidur.\n\nTuliskan satu pokok doa dan percayakan kepada-Nya hari ini.', en: 'Despite the king’s decree, Daniel kept praying three times a day. Prayer was not duty but breath. God hears every prayer, including those whispered before an exam or on a sleepless night.\n\nWrite down one prayer request and entrust it to Him today.' },
  { title: 'Roti yang Cukup untuk Hari Ini', ref: 'Matius 6:11', titleEn: 'Enough Bread for Today', id: 'Yesus mengajar kita berdoa meminta makanan secukupnya untuk hari ini. Kita sering cemas akan masa depan: nilai, kuliah, pekerjaan. Namun Tuhan mengundang kita hidup satu hari demi satu hari bersama-Nya.\n\nApa kekhawatiran yang perlu kamu serahkan hari ini?', en: 'Jesus taught us to ask for just enough bread for today. We worry about grades, college, careers. Yet God invites us to live one day at a time with Him.\n\nWhat worry do you need to hand over today?' },
  { title: 'Teman yang Menguatkan', ref: 'Pengkhotbah 4:9-10', titleEn: 'Friends Who Lift You Up', id: 'Berdua lebih baik daripada seorang diri. Jika yang seorang jatuh, yang lain menolong. Komunitas seperti Remda ada supaya tidak ada yang berjalan sendirian.\n\nKirim satu pesan semangat kepada temanmu hari ini.', en: 'Two are better than one. If one falls, the other helps. A community like Remda exists so nobody walks alone.\n\nSend one encouraging message to a friend today.' },
]

export type Prayer = {
  id: number; authorId: string; anon: boolean; cat: 'school' | 'family' | 'health' | 'personal'
  /** ISO timestamp; format on the client with timeAgo() from lib/format.ts */
  text: string; createdAt: string; prays: number; prayed: boolean; answered: boolean
  comments: { author: string; text: string }[]; updates: { at: string; text: string }[]
  /** Small-group-only prayer (null = whole community). */
  groupId: number | null
}
/** Seed data only (used by scripts/db-seed.ts). `hoursAgo` becomes created_at at seed time. */
export type PrayerSeed = Omit<Prayer, 'createdAt' | 'prayed' | 'groupId'> & { hoursAgo: number }
export const PRAYERS: PrayerSeed[] = [
  { id: 1, authorId: 'me', anon: false, cat: 'school', text: 'Mohon doakan ujian akhir semester saya minggu depan. Saya mau belajar dengan tenang dan tidak panik saat mengerjakan soal.', hoursAgo: 2, prays: 14, answered: false, comments: [{ author: 'Maria', text: 'Semangat Erick! Aku doakan ya.' }], updates: [] },
  { id: 2, authorId: 'm2', anon: false, cat: 'family', text: 'Ayah saya sedang dirawat di rumah sakit. Mohon doa untuk kesembuhan dan kekuatan buat ibu.', hoursAgo: 5, prays: 31, answered: false, comments: [{ author: 'Kak Debora', text: 'Kami doakan keluargamu, Dave. Tuhan menyertai.' }], updates: [] },
  { id: 3, authorId: 'x', anon: true, cat: 'personal', text: 'Aku sedang bergumul merasa tidak cukup baik dibanding teman-temanku. Doakan supaya aku bisa melihat diriku seperti Tuhan melihatku.', hoursAgo: 26, prays: 47, answered: false, comments: [], updates: [] },
  { id: 4, authorId: 'm5', anon: false, cat: 'health', text: 'Saya baru sembuh dari tifus tapi masih lemas. Doakan pemulihan penuh supaya bisa kembali ikut ibadah.', hoursAgo: 26, prays: 19, answered: false, comments: [], updates: [{ at: '24 Nov 2026, 19.10', text: 'Hari ini sudah bisa jalan-jalan sore. Puji Tuhan!' }] },
  { id: 5, authorId: 'm7', anon: false, cat: 'family', text: 'Doakan keluarga kami supaya damai dan saling mengampuni setelah pertengkaran minggu lalu.', hoursAgo: 50, prays: 26, answered: false, comments: [], updates: [] },
  { id: 6, authorId: 'm3', anon: false, cat: 'school', text: 'Aku mendaftar beasiswa kuliah. Doakan supaya Tuhan buka jalan sesuai kehendak-Nya.', hoursAgo: 74, prays: 38, answered: true, comments: [{ author: 'Erick', text: 'Selamat! Tuhan baik.' }], updates: [{ at: '22 Nov 2026, 08.00', text: 'Pengumuman keluar: aku lolos! Terima kasih doanya.' }] },
]

export const PRAYER_CATS = ['school', 'family', 'health', 'personal'] as const

export type Member = { id: string; name: string; role: Role; avatar: number; bday: string; bio?: string; groupId: number | null }
export const MEMBERS: Omit<Member, 'groupId'>[] = [
  { id: 'me', name: 'Erick', role: 'newcomer', avatar: 0, bday: '12-14' },
  { id: 'm2', name: 'Dave', role: 'member', avatar: 1, bday: '11-30' },
  { id: 'm3', name: 'Grace', role: 'member', avatar: 2, bday: '12-02' },
  { id: 'm4', name: 'Maria', role: 'member', avatar: 3, bday: '11-29' },
  { id: 'm5', name: 'Samuel', role: 'member', avatar: 4, bday: '01-19' },
  { id: 'm6', name: 'Kak Debora', role: 'mentor', avatar: 5, bday: '03-08' },
  { id: 'm7', name: 'Natalia', role: 'member', avatar: 6, bday: '12-08' },
  { id: 'm8', name: 'Kevin', role: 'team', avatar: 7, bday: '06-21' },
  { id: 'm9', name: 'Kak Yosia', role: 'admin', avatar: 8, bday: '09-15' },
  { id: 'm10', name: 'Hana', role: 'newcomer', avatar: 9, bday: '12-01' },
  { id: 'm11', name: 'Timotius', role: 'team', avatar: 10, bday: '04-04' },
  { id: 'm12', name: 'Ruth', role: 'member', avatar: 11, bday: '11-28' },
]

export type Mail = { id: number; from: string; text: string; opened: boolean; thanked: boolean }
export const MAILS: Mail[] = [
  { id: 1, from: 'Maria', text: 'Erick, aku doakan ujianmu lancar. Ingat, nilai bukan segalanya; Tuhan pegang masa depanmu.', opened: false, thanked: false },
  { id: 2, from: 'Kak Debora', text: 'Terima kasih sudah melayani minggu lalu. Tuhan memberkati ketulusanmu.', opened: false, thanked: false },
  { id: 3, from: 'Dave', text: 'Bro, semangat! Aku lagi doain kamu tiap pagi.', opened: true, thanked: true },
]

export type Song = { id: number; title: string; artist: string; type: 'praise' | 'worship'; key: string; lyrics: string }
export const SONGS: Song[] = [
  { id: 1, title: 'Kau Setia', artist: 'Tim Worship Remda', type: 'worship', key: 'G', lyrics: '[G]Kau setia di [D]sepanjang hari\n[Em]Kau menjaga [C]langkahku\n[G]Tak pernah Kau [D]tinggalkan aku\n[C]Setia-Mu [D]tak berubah\n\n[G]Kuangkat tangan [D]dan kupuji\n[Em]Nama-Mu yang [C]kudus\n[G]Hanya Engkau [D]yang layak\n[C]Kusembah [D]Engkau [G]Tuhan' },
  { id: 2, title: 'Muda Bersinar', artist: 'Tim Worship Remda', type: 'praise', key: 'C', lyrics: '[C]Kami muda, [F]kami berani\n[C]Berdiri bagi [G]Tuhan\n[C]Terang-Nya ada [F]dalam hati\n[C]Kami bersinar [G]bagi dunia\n\n[Am]Hei hei, [F]angkat suara\n[C]Bersorak [G]bagi Raja\n[Am]Hei hei, [F]kita bersama\n[C]Muda bersinar [G]bagi-[C]Nya' },
  { id: 3, title: 'Di Hadirat-Mu', artist: 'Tim Worship Remda', type: 'worship', key: 'D', lyrics: '[D]Di hadirat-Mu [A]aku tenang\n[Bm]Segala beban [G]kuserahkan\n[D]Damai-Mu yang [A]melampaui akal\n[G]Memenuhi [A]hatiku [D]kini' },
  { id: 4, title: 'Daniel Tak Gentar', artist: 'Tim Worship Remda', type: 'praise', key: 'E', lyrics: '[E]Daniel tak gentar, [A]ia berdoa\n[E]Singa pun diam, [B]Tuhan menjaga\n[E]Jika Tuhan [A]di pihak kita\n[E]Siapa yang [B]dapat melawan [E]kita' },
  { id: 5, title: 'Cukuplah Anugerah-Mu', artist: 'Tim Worship Remda', type: 'worship', key: 'A', lyrics: '[A]Cukuplah anugerah-[E]Mu bagiku\n[F#m]Dalam lemahku [D]kuat-Mu nyata\n[A]Kasih-Mu tak [E]bertepi\n[D]Cukuplah [E]Kau bagiku [A]Tuhan' },
  { id: 6, title: 'Sorak Sorai', artist: 'Tim Worship Remda', type: 'praise', key: 'F', lyrics: '[F]Sorak sorai, [Bb]bertepuk tangan\n[F]Nyanyikan lagu [C]kemenangan\n[F]Yesus Raja [Bb]kita semua\n[F]Dialah layak [C]dipuji [F]selalu' },
]

export type PPT = { id: number; title: string; date: string; speaker: string; slides: string[] }
export const PPTS: PPT[] = [
  { id: 1, title: 'Berani Seperti Daniel', date: '23 Nov 2026', speaker: 'Kak Yosia', slides: ['Berani Seperti Daniel', 'Daniel 1:8 — Berketetapan hati', 'Tiga Keputusan Kecil yang Mengubah Hidup', 'Setia Saat Tidak Ada yang Melihat', 'Tantangan Minggu Ini'] },
  { id: 2, title: 'Identitas di dalam Kristus', date: '16 Nov 2026', speaker: 'Kak Debora', slides: ['Siapa Aku?', 'Efesus 2:10 — Buatan Allah', 'Bukan Ukuran Likes', 'Dikasihi Tanpa Syarat', 'Respons Kita'] },
  { id: 3, title: 'Doa Bukan Sekadar Daftar Minta', date: '9 Nov 2026', speaker: 'Kevin', slides: ['Doa Itu Relasi', 'Matius 6:9-13', 'Pola Doa Bapa Kami', 'Waktu Teduh Praktis', 'Mari Berdoa'] },
]
export type Vid = { id: number; title: string; yt: string; by: string }
export const PODCASTS: Vid[] = [
  { id: 1, title: 'Ep. 1 — Iman di Tengah Tekanan Sekolah', yt: 'nQWFzMvCfLE', by: 'Remda Podcast' },
  { id: 2, title: 'Ep. 2 — Berdamai dengan Diri Sendiri', yt: 'dy9nwe9_xzw', by: 'Remda Podcast' },
  { id: 3, title: 'Ep. 3 — Pacaran dan Kekudusan', yt: 'nQWFzMvCfLE', by: 'Remda Podcast' },
]
export const TESTIMONIES: Vid[] = [
  { id: 1, title: 'Kesaksian Grace: Dari Takut Jadi Berani', yt: 'dy9nwe9_xzw', by: 'Grace' },
  { id: 2, title: 'Kesaksian Dave: Tuhan Pulihkan Keluargaku', yt: 'nQWFzMvCfLE', by: 'Dave' },
]

/** Event as returned by the API. Times are ISO (UTC); display them with lib/format.ts helpers (WIB). */
export type EventT = {
  id: number; title: string; place: string; desc: string; going: number
  startsAt: string
  /** Optional end for multi-day events; when null the event is assumed to last DEFAULT_EVENT_HOURS. */
  endsAt: string | null
}

/**
 * Seed data only (scripts/db-seed.ts). Times are WIB wall-clock ("YYYY-MM-DDTHH:mm").
 * `next-sunday` = the coming Sunday 09:30 WIB at seed time, so the demo always has a current weekly service.
 */
export type EventSeed = Omit<EventT, 'id' | 'startsAt' | 'endsAt'> & { startsAt: string | 'next-sunday'; endsAt?: string }
export const EVENTS: EventSeed[] = [
  { title: 'Ibadah Remda Minggu', startsAt: 'next-sunday', place: 'Gereja Daniel, Aula Lantai 2', desc: 'Ibadah mingguan dengan worship, firman, dan sesi sharing kelompok kecil.', going: 42 },
  { title: 'Natal Remda: Terang di Tengah Gelap', startsAt: '2026-12-19T17:00', place: 'Gereja Daniel, Aula Utama', desc: 'Perayaan Natal remaja dengan drama, paduan suara, dan makan malam bersama.', going: 68 },
  { title: 'Retret Remda Akhir Tahun', startsAt: '2027-01-02T07:00', endsAt: '2027-01-04T12:00', place: 'Villa Bukit Doa, Lembang', desc: 'Tiga hari dua malam untuk refleksi, game, dan bertumbuh bersama.', going: 35 },
  { title: 'Bakti Sosial Panti Asuhan', startsAt: '2025-11-08T10:00', place: 'Panti Asuhan Kasih Bunda', desc: 'Berbagi kasih lewat kunjungan, permainan, dan donasi kebutuhan sehari-hari.', going: 30 },
  { title: 'Remda Fun Camp', startsAt: '2026-09-14T08:00', place: 'Taman Wisata Alam Cibodas', desc: 'Outbound seru dan malam api unggun penuh pujian.', going: 55 },
  { title: 'Bible Quiz Night', startsAt: '2026-10-10T18:30', place: 'Gereja Daniel, Aula Lantai 2', desc: 'Kompetisi antar kelompok kecil seputar kisah Alkitab.', going: 40 },
]

/* ---------------- Small groups (kelompok kecil) ---------------- */

export type GroupAnnouncement = { id: number; authorId: string; authorName: string; text: string; createdAt: string }
/** `heldOn` is a calendar date "YYYY-MM-DD" (WIB); `attendees` are member ids. */
export type GroupMeeting = { id: number; heldOn: string; note: string; attendees: string[] }
export type GroupT = {
  id: number; name: string; description: string; leaderId: string | null
  /** 0 = Sunday … 6 = Saturday */
  meetingDay: number | null
  /** "HH:mm" WIB */
  meetingTime: string | null
  meetingPlace: string
  memberIds: string[]
  announcements: GroupAnnouncement[]
  meetings: GroupMeeting[]
}

/** Seed data only (scripts/seed.ts). */
export const GROUPS = [
  {
    name: 'KK Daniel', description: 'Kelompok kecil kelas 10–11. Sharing, doa, dan baca Alkitab bareng.',
    leaderId: 'm6', meetingDay: 3, meetingTime: '18:30', meetingPlace: 'Rumah Kak Debora',
    memberIds: ['m2', 'm3', 'm4', 'm6'],
    announcements: [{ authorId: 'm6', text: 'Rabu ini kita bahas Daniel 3. Jangan lupa bawa Alkitab ya!', hoursAgo: 30 }],
    meetings: [{ daysAgo: 7, note: 'Daniel 2: mimpi Nebukadnezar', attendees: ['m2', 'm3', 'm6'] }],
    prayers: [] as { authorId: string; text: string; cat: Prayer['cat']; hoursAgo: number }[],
  },
  {
    name: 'KK Yosua', description: 'Kelompok kecil kelas 12 dan mahasiswa baru.',
    leaderId: 'm11', meetingDay: 5, meetingTime: '19:00', meetingPlace: 'Ruang Kelas 3, Gereja Daniel',
    memberIds: ['me', 'm5', 'm7', 'm11', 'm12'],
    announcements: [{ authorId: 'm11', text: 'Jumat ini KK pindah ke rumah Ruth, jam tetap 19.00. Sampai ketemu!', hoursAgo: 5 }],
    meetings: [{ daysAgo: 6, note: 'Yosua 1:9 — kuat dan teguh', attendees: ['m5', 'm7', 'm11'] }],
    prayers: [{ authorId: 'm7', text: 'Doakan aku yang lagi sulit fokus belajar menjelang ujian. Cerita lengkapnya pas KK ya.', cat: 'school' as Prayer['cat'], hoursAgo: 8 }],
  },
]

export const DAY_KEYS = ['day_sun', 'day_mon', 'day_tue', 'day_wed', 'day_thu', 'day_fri', 'day_sat'] as const

export const TRIVIA = [
  { q: 'Siapa yang dilempar ke gua singa karena berdoa?', o: ['Daniel', 'Yusuf', 'Elia', 'Paulus'], a: 0 },
  { q: 'Berapa jumlah murid Yesus?', o: ['7', '10', '12', '70'], a: 2 },
  { q: 'Siapa yang membangun bahtera?', o: ['Musa', 'Nuh', 'Abraham', 'Daud'], a: 1 },
  { q: 'Kitab pertama dalam Alkitab adalah…', o: ['Keluaran', 'Kejadian', 'Mazmur', 'Matius'], a: 1 },
  { q: 'Siapa yang mengalahkan Goliat?', o: ['Saul', 'Yonatan', 'Daud', 'Simson'], a: 2 },
  { q: 'Di kota apa Yesus dilahirkan?', o: ['Nazaret', 'Betlehem', 'Yerusalem', 'Kapernaum'], a: 1 },
  { q: 'Siapa yang menyangkal Yesus tiga kali?', o: ['Yudas', 'Tomas', 'Petrus', 'Yohanes'], a: 2 },
  { q: 'Siapa raja yang terkenal dengan hikmatnya?', o: ['Salomo', 'Herodes', 'Hizkia', 'Yosia'], a: 0 },
]
export const SCRAMBLES = [VERSES[1], VERSES[2], VERSES[7], VERSES[3]].map((v) => ({ ref: v.ref, text: v.id }))

export const wedding={
 theme:'Wedding Embroidery Classic',demo:false,
 url:'https://fakhri-asya.riungin.my.id',
 apiBase:'https://api.riungin.id',
 eventSlug:'fakhri-asya',
 groom:{nickname:'Fakhri',fullName:'Muhammad Fakhri Tadiansyah',father:'Bapak Ir. Deddy Hartady, M.M., Ph.D.',mother:'Ibu Tatik Afriyanti'},
 bride:{nickname:'Asya',fullName:'Raisya Lutfia Fanani',father:'Bapak Jaenal Fanani',mother:'Ibu Nani Heryani'},
 date:'2027-01-31',start:'2027-01-31T08:00:00+07:00',end:'2027-01-31T15:00:00+07:00',
 venue:'Rumah Rias Idah Sumardi',
 address:'Jl. Bioskop Atom No.22, Karang Asem Timur, Kec. Citeureup, Kab. Bogor, Jawa Barat 16810',
 mapUrl:'https://maps.app.goo.gl/fSZcVf9QKsxwt8jL9?g_st=ic',
 bank:'Bank BCA',account:'7420375624',accountHolder:'M Fakhri',
 accounts:[
  {bank:'Bank BCA',account:'7420375624',holder:'M Fakhri'},
  {bank:'Bank BCA',account:'1671746096',holder:'Raisya LF'}
 ]
};

// 1 Main Card (Akad Nikah)
export const mainEvent={
 id:'akad',
 isMain:true,
 eyebrow:'Acara Utama · Akad Nikah',
 title:'Akad Nikah',
 dayLabel:'Minggu,',
 dayNum:'31',
 monthYear:'Januari 2027',
 fullDate:'Minggu, 31 Januari 2027',
 shortDate:'31.01.2027',
 coverDate:'31 · 01 · 2027',
 city:'Bogor',
 timeLabel:'Pukul',
 time:'08.00 WIB – Selesai',
 start:'2027-01-31T08:00:00+07:00',
 end:'2027-01-31T10:00:00+07:00',
 calendarDates:'20270131T010000Z/20270131T030000Z',
 calendarDetails:'Akad Nikah Muhammad Fakhri Tadiansyah & Raisya Lutfia Fanani. Minggu, 31 Januari 2027 pukul 08.00 WIB – Selesai di Rumah Rias Idah Sumardi, Bogor.',
 venue:'Rumah Rias Idah Sumardi',
 addressHtml:'Jl. Bioskop Atom No.22, Karang Asem Timur,<br>Kec. Citeureup, Kab. Bogor, Jawa Barat 16810',
 address:'Jl. Bioskop Atom No.22, Karang Asem Timur, Kec. Citeureup, Kab. Bogor, Jawa Barat 16810',
 mapUrl:'https://maps.app.goo.gl/fSZcVf9QKsxwt8jL9?g_st=ic',
 rsvpLocation:'Bogor'
};

// 3 Additional Split Reception Cards (assigned per guest via invitation_events or ?sesi=1|2|3)
export const receptionSessions={
 '1':{
  id:'resepsi-1',
  key:'1',
  isMain:false,
  eyebrow:'Rangkaian Acara · Resepsi 1',
  title:'Resepsi · Sesi 1',
  dayLabel:'Minggu,',
  dayNum:'31',
  monthYear:'Januari 2027',
  fullDate:'Minggu, 31 Januari 2027',
  shortDate:'31.01.2027',
  coverDate:'31 · 01 · 2027',
  city:'Bogor',
  timeLabel:'Pukul',
  time:'11.00 – 13.00 WIB',
  start:'2027-01-31T11:00:00+07:00',
  end:'2027-01-31T13:00:00+07:00',
  calendarDates:'20270131T040000Z/20270131T060000Z',
  calendarDetails:'Resepsi Sesi 1 Pernikahan Muhammad Fakhri Tadiansyah & Raisya Lutfia Fanani. Minggu, 31 Januari 2027 pukul 11.00 – 13.00 WIB di Rumah Rias Idah Sumardi, Bogor.',
  venue:'Rumah Rias Idah Sumardi',
  addressHtml:'Jl. Bioskop Atom No.22, Karang Asem Timur,<br>Kec. Citeureup, Kab. Bogor, Jawa Barat 16810',
  address:'Jl. Bioskop Atom No.22, Karang Asem Timur, Kec. Citeureup, Kab. Bogor, Jawa Barat 16810',
  mapUrl:'https://maps.app.goo.gl/fSZcVf9QKsxwt8jL9?g_st=ic',
  rsvpLocation:'Rumah Rias Idah Sumardi, Bogor'
 },
 '2':{
  id:'resepsi-2',
  key:'2',
  isMain:false,
  eyebrow:'Rangkaian Acara · Resepsi 2',
  title:'Resepsi · Sesi 2',
  dayLabel:'Minggu,',
  dayNum:'31',
  monthYear:'Januari 2027',
  fullDate:'Minggu, 31 Januari 2027',
  shortDate:'31.01.2027',
  coverDate:'31 · 01 · 2027',
  city:'Bogor',
  timeLabel:'Pukul',
  time:'13.00 – 15.00 WIB',
  start:'2027-01-31T13:00:00+07:00',
  end:'2027-01-31T15:00:00+07:00',
  calendarDates:'20270131T060000Z/20270131T080000Z',
  calendarDetails:'Resepsi Sesi 2 Pernikahan Muhammad Fakhri Tadiansyah & Raisya Lutfia Fanani. Minggu, 31 Januari 2027 pukul 13.00 – 15.00 WIB di Rumah Rias Idah Sumardi, Bogor.',
  venue:'Rumah Rias Idah Sumardi',
  addressHtml:'Jl. Bioskop Atom No.22, Karang Asem Timur,<br>Kec. Citeureup, Kab. Bogor, Jawa Barat 16810',
  address:'Jl. Bioskop Atom No.22, Karang Asem Timur, Kec. Citeureup, Kab. Bogor, Jawa Barat 16810',
  mapUrl:'https://maps.app.goo.gl/fSZcVf9QKsxwt8jL9?g_st=ic',
  rsvpLocation:'Rumah Rias Idah Sumardi, Bogor'
 },
 '3':{
  id:'resepsi-3',
  key:'3',
  isMain:false,
  eyebrow:'Rangkaian Acara · Resepsi 3',
  title:'Resepsi · Sesi 3',
  dayLabel:'Senin,',
  dayNum:'01',
  monthYear:'Februari 2027',
  fullDate:'Senin, 1 Februari 2027',
  shortDate:'01.02.2027',
  coverDate:'01 · 02 · 2027',
  city:'Jakarta',
  timeLabel:'Pukul',
  time:'18.30 – 21.00 WIB',
  start:'2027-02-01T18:30:00+07:00',
  end:'2027-02-01T21:00:00+07:00',
  calendarDates:'20270201T113000Z/20270201T140000Z',
  calendarDetails:'Resepsi Sesi 3 Pernikahan Muhammad Fakhri Tadiansyah & Raisya Lutfia Fanani. Senin, 1 Februari 2027 pukul 18.30 – 21.00 WIB di Amanaia Satrio, Jakarta Selatan.',
  venue:'Amanaia Satrio',
  addressHtml:'Jl. Prof. DR. Satrio No.181, RT.1/RW.6, Karet Semanggi,<br>Kec. Setiabudi, Kota Jakarta Selatan, DKI Jakarta 12930',
  address:'Jl. Prof. DR. Satrio No.181, RT.1/RW.6, Karet Semanggi, Kec. Setiabudi, Kota Jakarta Selatan, DKI Jakarta 12930',
  mapUrl:'https://maps.app.goo.gl/v97XFh6f2AV4y4D37?g_st=ic',
  rsvpLocation:'Amanaia Satrio, Jakarta Selatan'
 }
};

export const photos=[
 {src:'/assets/gallery-1.webp?v=20261221',alt:'Fakhri dan Asya duduk berbincang di tepi karang pantai'},
 {src:'/assets/gallery-2.webp?v=20261221',alt:'Fakhri dan Asya bergandengan tangan di tepi pantai saat senja'},
 {src:'/assets/quote-bg.webp?v=20261221',alt:'Siluet Fakhri dan Asya menikmati matahari terbenam di tepi laut'}
];

export const sampleWishes=[];

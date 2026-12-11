// wyn 일정 데이터 파일
// 일정, 라이브 이름, 곡 목록은 전부 여기서만 고치면 돼. (app.js는 손대지 않아도 됨)
//
// 일정 종류(kind): "live" = solanin live, "unit" = 유닛 연습, "group" = solanin 연습,
//                  "appt" = 개인 약속, "me" = 개인 일정, "study" = 자기계발
// 새 달은 months 배열에 추가하면 위쪽 달 전환에 나타난다.

window.WYN_DATA = {
  // 「終わり」 D-day 기준일
  endDate: { y: 2027, mo: 6, d: 5 },

  // 페이지 아래 고정 메모 체크리스트
  someday: [
    "배대지 작성",
    "시트 정리",
    "봇 만들기",
    "필름 구매 돈 빼기",
    "의상 잔금 내기",
    "SE 외주 잔금 내기",
  ],

  colors: {
    live: { bg: "#FFFFFF", fg: "#111111", name: "solanin live", border: "#E6E6E6" },
    group: { bg: "#6E5D52", fg: "#FFFFFF", name: "solanin 연습", border: "#5A4C44" },
    unit: { bg: "#A9D8F5", fg: "#1f2a33", name: "유닛 연습", border: "#8EC4E8" },
    appt: { bg: "#EEFAF5", fg: "#111111", name: "개인 약속", border: "#CDEBDD" },
    me: { bg: "#FFF4F7", fg: "#111111", name: "개인 일정", border: "#F3D3DC" },
    study: { bg: "#FFFBE8", fg: "#111111", name: "자기계발", border: "#EFE2A8" },
  },

  // 라이브 공연명 ("월/일": "공연명"). 없으면 "공연명"으로 표시돼.
  liveNames: {
    "11/28": "CUSE HACKER 2ND RELEASE EVENT",
    "11/29": "letter",
    "12/1": "큐피드 주의보",
    "12/5": "Re:Bow ~ HCST Reboot Release Live ~",
    "12/6": "solanin Release Event: Haze",
    "12/8": "mugen stage vol.11",
    "12/11": "FIRST DIVE",
    "12/13": "null",
    "12/15": "오늘도 아이돌 vol.39",
    "12/16": "BOUND RUSH vol.7",
    "12/22": "PIXEL PARTY vol.2",
    "12/25": ["IDOL FEVER MEGA STAGE [CHRISTMAS SPECIAL] - DAY", "FLIP PLAY VOL.8 Christmas Day & Night Special"],
    "12/26": "BOUND RUSH vol.8",
    "12/27": "2026 RIKO Birthday 『HELLO SUNSHINE!』",
    "12/31": "DESTINESIA",
  },

  // 세트리스트 버튼: 오리지널곡(발매순)
  originals: ["Awaken", "Blind", "Shadow", "Overdose", "Midnight", "Polaris", "Promise", "My Dear", "Haze"],

  // 세트리스트 버튼: 커버곡 ("그룹명 - 곡명", 같은 그룹끼리 묶음)
  covers: [
    "airattic - ディストーション",
    "airattic - サーチライト",
    "yosugala - アステリズム",
    "yosugala - ソラノナミダ",
    "yosugala - My Dear",
    "Devil ANTHEM. - 夜明けの軌跡",
    "INUWASI - Altair",
    "Ringwanderung - Last Summer Daydream",
    "THE ORCHESTRA TOKYO - STRiNGS",
  ],

  months: [
  {
    key: "2026-12",
    label: "2026년 12월",
    summary: "라이브와 연습이 많아서 빈 날(3, 12, 19, 20, 24, 28, 30일)에 큰 일을 몰았어.",
    note: "매일: 씻기, 집이 정돈돼 있는지 확인하고 청소하기, 홈트 30분\n월요일: 네일 관리\n수요일, 토요일: 관리의 날(헤어팩, 바디 스크럽)",
    weeks: [
      { value: "w1", label: "1주차", from: 1, to: 5, goal: "인스타 콘셉트 정하고 운전 필기 공부 시작하기" },
      { value: "w2", label: "2주차", from: 6, to: 12, goal: "12월 콘텐츠 달력 짜고 12일에 첫 자기관리 영상 찍기" },
      { value: "w3", label: "3주차", from: 13, to: 19, goal: "운전 필기 마무리하고 17일에 운전 연수 예약하기" },
      { value: "w4", label: "4주차", from: 20, to: 26, goal: "연말 지출 조심하고 24일에 2027 목표 세우기" },
      { value: "w5", label: "5주차", from: 27, to: 31, goal: "28일 콘텐츠 올리고 한 해 마무리" },
    ],
    good: [
      { title: "4일 (금)", detail: "체험단, 공부" },
      { title: "12일 (토)", detail: "부업, 협찬, 콘텐츠 촬영" },
      { title: "16일 (수)", detail: "공식 서류, 협찬 메일" },
      { title: "24일 (목)", detail: "내년 계획, 공부" },
      { title: "28일 (월)", detail: "요리, 홈트 콘텐츠" },
    ],
    bad: [
      { title: "6일 (일)", detail: "운전, 계약, 큰 싸움 피하기" },
      { title: "18일 (금)", detail: "바깥 일정, 운전 미루기" },
      { title: "22일 (화)", detail: "돈 결정, 과소비, 말다툼 피하기" },
      { title: "30일 (수)", detail: "운전, 논쟁, 과음 피하기" },
    ],
    days: [
      { d: 1, w: "화", star: 3, fixed: [["live", "아이슈 리리"], ["group", "제주도 귀국 (오전)"]], short: "소품 목록", plan: "오전 중국어, 낮에 옷 콘텐츠 소품 목록 적기", tip: "충동 구매 조심, 남자친구한테 서운한 말은 하루 미루기" },
      { d: 2, w: "수", star: 2, fixed: [["group", "13:00 의상 수령"], ["group", "14:00~18:00 solanin 연습"], ["group", "21:00~23:00 아샤 촬영"]], short: "", plan: "오전 가벼운 홈트, 연습과 촬영만 소화하기", tip: "이사 문의, 계약, 깊은 대화 피하기" },
      { d: 3, w: "목", star: 4, fixed: [["group", "시간 미정 solanin 연습"]], short: "인스타 콘셉트", plan: "오전 인스타 콘셉트 정하기, 오후 운전 필기 공부, 저녁 중국어 단어 외우기", tip: "갑작스러운 결정과 말다툼 피하기" },
      { d: 4, w: "금", star: 5, luck: "good", fixed: [["unit", "17:30~19:00 리코"], ["unit", "19:00~22:00 제로"], ["me", "11:00 병원"]], short: "체험단 신청", plan: "오전 체험단 신청, 낮에 부업 아이디어 적어 두고 19시 생탄 가기", tip: "말투만 부드럽게" },
      { d: 5, w: "토", star: 4, fixed: [["live", "하챠시테 리리"]], short: "운전 필기", plan: "오전 운전 필기 공부, 공연 전 방 정리", tip: "서두르지 말고 천천히 확인하기" },
      { d: 6, w: "일", star: 2, luck: "bad", fixed: [["live", "리리이베"]], short: "", plan: "공연은 대중교통으로 가고, 집에선 스킨케어만 하고 쉬기", tip: "운전, 장거리 이동, 계약, 큰 말다툼 꼭 피하기" },
      { d: 7, w: "월", star: 3, fixed: [["unit", "16:00~19:00 리유"], ["unit", "19:00~23:00 리코"]], short: "콘텐츠 달력", plan: "오전에 12월 콘텐츠 달력 짜기", tip: "낮 12시 이후엔 말이 세질 수 있으니 중요한 대화는 짧게" },
      { d: 8, w: "화", star: 4, fixed: [["live", "소라닌 주최"]], short: "요리 촬영", plan: "오전 요리 사진이나 영상 찍기, 중국어 복습", tip: "혼자 고민 빠지지 말고 자극적인 음식 줄이기" },
      { d: 9, w: "수", star: 2, fixed: [["unit", "11:00~13:00 리유"], ["unit", "16:00~19:00 리유"]], short: "", plan: "오전 게시물 초안만 쓰고 가벼운 스트레칭", tip: "감정적인 업로드, 충동 지원, 큰 약속 보류" },
      { d: 10, w: "목", star: 2, fixed: [["unit", "13:00~15:00 리코"], ["group", "15:00~20:00 solanin 연습"], ["me", "모찌 가는 날"]], short: "", plan: "오전에 고양이 짐 챙겨서 보내 주기, 연습 후 바로 쉬고 일찍 자기", tip: "과로, 말다툼, 야식 피하기" },
      { d: 11, w: "금", star: 4, fixed: [["live", "오히로메"]], short: "코디 촬영", plan: "오전 목 아래 옷 코디 촬영, 남자친구랑 가볍게 만나기 좋은 날", tip: "남과 비교, 소비 참기" },
      { d: 12, w: "토", star: 5, luck: "good", fixed: [], short: "루틴 촬영", plan: "오전 자기관리 루틴 촬영, 오후 체험단 신청과 협찬·부업 문의, 저녁 편집", tip: "돈 얘기는 신중하게, 서두르지 않기" },
      { d: 13, w: "일", star: 3, fixed: [["live", "이브신그룹"]], short: "가계부", plan: "오전 가계부 정리, 다음 주 일정 확인", tip: "서운한 말 참고 잠 충분히 자기" },
      { d: 14, w: "월", star: 2, fixed: [["unit", "13:00~16:00 리유"], ["group", "16:00~19:00 solanin 연습"]], short: "", plan: "오전 집에서 중국어, 연습 끝나면 콘텐츠 기획만", tip: "이사 견적, 계약, 진지한 대화 피하기" },
      { d: 15, w: "화", star: 4, fixed: [["live", "옥타바리움"]], short: "운전 필기", plan: "오전 운전 필기 공부, 인스타 게시 계획 세우기", tip: "이사나 이직 같은 큰 결정은 오늘 말고" },
      { d: 16, w: "수", star: 5, luck: "good", fixed: [["live", "바운드러쉬"], ["unit", "17:00~18:00 리유"]], short: "이사 조사", plan: "오전 원하는 동네랑 예산 정리하고 매물 앱 둘러보기, 협찬 메일 보내기", tip: "메일 말투만 부드럽게" },
      { d: 17, w: "목", star: 3, fixed: [["group", "16:00~19:00 solanin 연습"]], short: "연수 예약", plan: "오전 운전 연수 예약, 홈트 30분", tip: "한 번에 다 하려고 하지 않기" },
      { d: 18, w: "금", star: 2, luck: "bad", fixed: [["unit", "12:00~14:00 리유"], ["group", "14:00~17:00 solanin 연습"], ["appt", "라니"]], short: "", plan: "연습 끝나면 바로 집에 와서 간단한 요리만", tip: "운전, 바깥 일정, 계약, 큰 말다툼 피하기" },
      { d: 19, w: "토", star: 2, fixed: [["appt", "라니"]], short: "스킨케어 촬영", plan: "스킨케어 손 클로즈업만 찍어 두고, 업로드는 내일 하기", tip: "감정적인 게시물, 잔소리 참기" },
      { d: 20, w: "일", star: 4, fixed: [["appt", "라니"]], short: "업로드", plan: "어제 찍은 거 업로드, 자기관리 루틴 점검, 인스타 프로필 다듬기", tip: "과하게 고민하지 말고 따뜻한 음식 먹기" },
      { d: 21, w: "월", star: 2, fixed: [], short: "", plan: "평소 루틴만 유지하고 가벼운 홈트", tip: "큰 지출, 필요 없는 약속 잡지 않기" },
      { d: 22, w: "화", star: 2, luck: "bad", fixed: [["live", "라이브"]], short: "", plan: "라이브 끝나면 바로 쉬고 가계부만 보기, 동지라 몸 따뜻하게", tip: "큰 쇼핑, 돈 결정, 감정 싸움 꼭 피하기" },
      { d: 23, w: "수", star: 4, fixed: [["unit", "13:00~15:00 리코"], ["group", "15:00~20:00 solanin 연습"]], short: "요리 촬영", plan: "연습 후 홈파티 요리 촬영이나 옷 코디 촬영, 남자친구랑 편한 시간", tip: "과식, 과소비만 조심" },
      { d: 24, w: "목", star: 5, luck: "good", fixed: [], short: "2027 목표", plan: "오전 2027 목표 적기, 오후 1월 콘텐츠 기획, 저녁 중국어 공부와 집에서 자기관리", tip: "사람 많이 만나기보다 집에서 보내기" },
      { d: 25, w: "금", star: 3, fixed: [["live", "에덴"], ["live", "플립"]], short: "", plan: "공연 사이에 밀린 사진 고르기, 가볍게 크리스마스 보내기", tip: "서운한 감정 바로 말하지 않기, 잠 챙기기" },
      { d: 26, w: "토", star: 2, fixed: [["live", "내한"]], short: "", plan: "오전 휴식, 가벼운 산책, 집에서 푹 쉬기", tip: "이사, 계약, 진지한 대화 피하기" },
      { d: 27, w: "일", star: 3, fixed: [["live", "리코생탄"]], short: "촬영 준비", plan: "오전 내일 촬영 준비, 중국어 복습, 방 정리", tip: "말은 짧게, 결정은 보류" },
      { d: 28, w: "월", star: 5, luck: "good", fixed: [], short: "요리·홈트 촬영", plan: "오전 요리 촬영, 오후 홈트 촬영해서 올리기, 저녁 체험단 지원", tip: "반응 없어도 초조해하지 않기" },
      { d: 29, w: "화", star: 3, fixed: [["group", "14:00~17:00 solanin 연습"]], short: "영상 편집", plan: "오전 28일 영상 편집, 연습 후 중국어 복습", tip: "올리기 전에 글 톤 한 번 더 확인" },
      { d: 30, w: "수", star: 2, luck: "bad", fixed: [["me", "집 대청소"]], short: "", plan: "집에서 스킨케어하고 가벼운 정리만, 약속은 줄이기", tip: "운전, 연말 모임 논쟁, 과음 피하기" },
      { d: 31, w: "목", star: 2, fixed: [["live", "이수 주최"]], short: "새해 목표", plan: "공연 전 집에서 한 해 짧게 정리하고 새해 목표 적기", tip: "과한 술과 소비, 무거운 대화 피하기" },
    ],
  },
  {
    key: "2026-11",
    label: "2026년 11월",
    summary: "28·29일 라이브, 30일 제주 출국.",
    note: "매일: 씻기, 집이 정돈돼 있는지 확인하고 청소하기, 홈트 30분\n월요일: 네일 관리\n수요일, 토요일: 관리의 날(헤어팩, 바디 스크럽)",
    weeks: [
      { value: "wend", label: "11월 말", from: 28, to: 30, goal: "28·29일 공연 소화하고 30일 제주 출국" },
    ],
    good: [],
    bad: [],
    days: [
      { d: 28, w: "토", star: 0, fixed: [["live", "CUSE HACKER"]], short: "", plan: "CUSE HACKER 2ND RELEASE EVENT 공연", tip: "" },
      { d: 29, w: "일", star: 0, fixed: [["live", "letter"]], short: "", plan: "letter 공연", tip: "", extra: ["유아 의상 가지러 가기", "프리즘에 짐 맡기기"] },
      { d: 30, w: "월", star: 0, fixed: [["group", "제주도 출국"]], short: "", plan: "제주도 출국", tip: "", extra: ["특전권 주문", "티셔츠 발주", "11월 주최 메아테 정산", "11/24 수익 정리·공금 입금", "수익·지출 시트 정리"] },
    ],
  },
],
};

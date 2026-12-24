// 6 chủ đề công việc dựng sẵn — đổi lộ trình Ngày 31–90 tức thì cả khi ngoại tuyến.
const tracks = {
  general: {
    id: "general",
    name: "Tổng quát & Đời sống",
    short: "Tổng quát",
    desc: "Lộ trình 90 ngày gốc: giao tiếp đời sống, phỏng vấn và làm việc quốc tế.",
    keywords: ["small talk", "clarify", "STAR story", "follow-up", "action items", "trade-off"],
    dayOverrides: {}
  },
  tech: {
    id: "tech",
    name: "IT & Kỹ sư phần mềm",
    short: "IT / Dev",
    desc: "Standup, code review, giải thích kiến trúc, ước lượng tiến độ và xử lý sự cố.",
    keywords: ["deployment", "bottleneck", "trade-off", "root cause", "pull request", "scope creep", "backward compatible", "milestone"],
    workOverrides: {
      4: "Cập nhật CV kỹ thuật, GitHub và LinkedIn bằng tiếng Anh: nêu rõ bài toán, công nghệ bạn chọn và kết quả đo được.",
      8: "Lưu 5 bình luận PR và email báo cáo sự cố (incident update) vào sổ tay, đọc thành tiếng để kiểm tra giọng điệu khách quan.",
      9: "Tự điều phối một buổi daily standup hoặc sprint review: chốt blocker, người xử lý và thời hạn."
    },
    dayOverrides: {
      31: {
        title: "Giới thiệu hành trình kỹ sư",
        goal: "Tóm tắt nền tảng kỹ thuật, hệ thống đã làm và vai trò thật của bạn trong 60 giây.",
        tip: "Nói rõ bài toán bạn giải quyết thay vì chỉ liệt kê tên framework.",
        turns: [
          ["Tell me about your engineering background.", "I'm a software engineer focusing on web backends and APIs.", "Mình là kỹ sư phần mềm, tập trung vào backend web và API."],
          ["What kind of systems have you worked on?", "I built internal tools that helped cut manual reporting time.", "Mình từng xây công cụ nội bộ giúp giảm thời gian báo cáo thủ công."],
          ["What role are you looking for next?", "I'd like to join a product team working with international engineers.", "Mình muốn vào một đội sản phẩm làm việc cùng các kỹ sư quốc tế."]
        ]
      },
      38: {
        title: "Giải thích quyết định kỹ thuật",
        goal: "Trình bày lý do chọn giải pháp và đánh đổi (trade-off) bằng tiếng Anh ngắn gọn.",
        tip: "Dùng cấu trúc: phương án chọn → lý do chính → rủi ro đã tính trước.",
        turns: [
          ["Why did you choose that architecture?", "It was simpler to maintain and met our latency target.", "Nó dễ bảo trì hơn và đáp ứng đúng mục tiêu độ trễ."],
          ["What trade-off did you have to accept?", "We gave up some flexibility upfront to ship faster.", "Nhóm chấp nhận bớt linh hoạt ban đầu để ra mắt sớm hơn."],
          ["What would you change if traffic grew ten times?", "I'd add caching at the edge and split heavy jobs into a queue.", "Mình sẽ thêm lớp cache ở edge và tách tác vụ nặng sang hàng đợi."]
        ]
      },
      45: {
        title: "Chuyện STAR về xử lý sự cố",
        goal: "Kể một lần sửa lỗi production theo đúng khung STAR mà không đổ lỗi.",
        tip: "Tập trung vào hành động cá nhân (I checked, I rolled back) và cách phòng ngừa.",
        turns: [
          ["Tell me about a tough production bug you fixed.", "A checkout timeout hit users right after a Friday release.", "Một lỗi quá thời gian thanh toán xảy ra ngay sau bản phát hành thứ Sáu."],
          ["What did you do first?", "I rolled back the release first, then traced the slow database query.", "Mình hoàn tác bản phát hành trước, rồi truy ra câu truy vấn chậm."],
          ["How did you prevent it from happening again?", "I added an automated load check to our deployment pipeline.", "Mình đã thêm bước kiểm tra tải tự động vào quy trình triển khai."]
        ]
      },
      52: {
        title: "Phỏng vấn thử vị trí kỹ thuật",
        goal: "Trả lời câu hỏi kỹ thuật + hỏi ngược lại về quy trình làm việc của nhóm.",
        tip: "Khi chưa rõ yêu cầu bài toán, hãy hỏi làm rõ trước khi đưa giải pháp.",
        turns: [
          ["How do you handle unclear product specs?", "I list my assumptions and confirm them with the PM before coding.", "Mình liệt kê các giả định và xác nhận với PM trước khi viết mã."],
          ["How do you give feedback in code reviews?", "I focus on edge cases and readability, and suggest concrete options.", "Mình tập trung vào trường hợp biên, độ dễ đọc và gợi ý phương án cụ thể."],
          ["Do you have any questions for our engineering team?", "Yes, how do you balance new features with tech debt each sprint?", "Có ạ, nhóm cân bằng giữa tính năng mới và nợ kỹ thuật mỗi sprint thế nào?"]
        ]
      },
      68: {
        title: "Daily Standup & báo blocker",
        goal: "Cập nhật việc đã làm, việc hôm nay và nêu blocker ngắn gọn dưới 45 giây.",
        tip: "Nói rõ bạn cần ai hỗ trợ và trước mấy giờ.",
        turns: [
          ["What's your update for today's standup?", "Yesterday I finished the auth API; today I'm writing integration tests.", "Hôm qua mình xong API xác thực; hôm nay mình viết kiểm thử tích hợp."],
          ["Are you blocked by anything?", "Yes, I'm waiting on staging credentials to verify the webhook.", "Có, mình đang chờ thông tin môi trường staging để kiểm tra webhook."],
          ["Who can unblock you?", "If DevOps shares the key by noon, I'll merge it today.", "Nếu DevOps gửi khóa trước trưa, mình sẽ gộp mã trong hôm nay."]
        ]
      },
      75: {
        title: "Đẩy lùi yêu cầu thêm phút chót",
        goal: "Bảo vệ tiến độ sprint một cách lịch sự và đưa ra hai lựa chọn rõ ràng.",
        tip: "Tránh nói thẳng 'No, impossible'; hãy nói 'We can do X if we move Y'.",
        turns: [
          ["Can we squeeze this extra filter into tomorrow's release?", "We can add it, but it will push QA back by two days.", "Mình có thể thêm, nhưng phần kiểm thử sẽ lùi lại hai ngày."],
          ["We really need the release on time.", "Then let's ship the core flow tomorrow and add the filter next sprint.", "Vậy ta phát hành luồng chính ngày mai và thêm bộ lọc vào sprint tới nhé."],
          ["Sounds fair. Can you note that in the ticket?", "Sure, I'll update the ticket and tag everyone right after this call.", "Được, mình sẽ cập nhật phiếu việc và gắn thẻ mọi người ngay sau cuộc gọi."]
        ]
      }
    }
  },
  product: {
    id: "product",
    name: "Product & Design (PM / UX)",
    short: "Product / UX",
    desc: "Ưu tiên lộ trình, bảo vệ giải pháp thiết kế, phỏng vấn người dùng và chốt scope.",
    keywords: ["user pain point", "priority", "trade-off", "prototype", "alignment", "success metric", "stakeholder", "iteration"],
    workOverrides: {
      4: "Chuẩn hóa portfolio/case study bằng tiếng Anh theo cấu trúc: vấn đề người dùng → phương án đã thử → tác động đo được.",
      9: "Tự dẫn một buổi design critique hoặc roadmap review: tóm tắt mục tiêu, 2 đánh đổi và quyết định cuối."
    },
    dayOverrides: {
      31: {
        title: "Giới thiệu tư duy sản phẩm",
        goal: "Nêu rõ cách bạn kết nối nhu cầu người dùng với mục tiêu kinh doanh.",
        tip: "Nhấn vào một cải tiến cụ thể thay vì nói chung chung về quy trình.",
        turns: [
          ["How would you describe your product approach?", "I start from real user friction and test small solutions quickly.", "Mình bắt đầu từ điểm vướng thực tế của người dùng và thử nghiệm nhanh giải pháp nhỏ."],
          ["Who do you partner with most closely?", "I work daily with engineers and support to prioritize fixes.", "Mình phối hợp hằng ngày với kỹ sư và bộ phận hỗ trợ để xếp ưu tiên sửa lỗi."],
          ["What kind of product excites you?", "Tools that turn a complex workflow into something effortless.", "Những công cụ biến quy trình phức tạp thành trải nghiệm thật nhẹ nhàng."]
        ]
      },
      45: {
        title: "Chuyện STAR về bất đồng ưu tiên",
        goal: "Kể cách bạn thuyết phục stakeholder bằng dữ liệu thay vì cảm tính.",
        tip: "Dùng động từ rõ: aligned, validated, narrowed the scope.",
        turns: [
          ["Tell me about a time stakeholders disagreed on priority.", "Sales wanted a custom feature, while onboarding drop-off was rising.", "Đội kinh doanh muốn tính năng riêng, trong khi tỉ lệ rời bỏ lúc mới dùng đang tăng."],
          ["How did you resolve it?", "I shared session clips and proposed a two-week onboarding fix first.", "Mình chia sẻ đoạn ghi trải nghiệm thật và đề xuất sửa luồng mở đầu trong hai tuần trước."],
          ["What was the outcome?", "Activation improved and we still shipped a lighter version for sales.", "Tỉ lệ kích hoạt tăng lên và nhóm vẫn giao được bản gọn cho đội kinh doanh."]
        ]
      },
      68: {
        title: "Trình bày giải pháp thiết kế",
        goal: "Giải thích lý do thiết kế và đón nhận góp ý mà không phòng thủ.",
        tip: "Hỏi ngược lại 'Which user scenario are you worried about?' để làm rõ góp ý.",
        turns: [
          ["Why did you remove that settings menu from the main screen?", "Most users only changed it once, and it cluttered the first view.", "Phần lớn người dùng chỉ chỉnh một lần, và nó làm rối màn hình đầu."],
          ["Won't power users struggle to find it?", "Good point. Let's test placing a shortcut inside the profile menu.", "Ý hay đấy. Mình thử đặt lối tắt trong mục hồ sơ để kiểm chứng nhé."],
          ["When can we review the updated prototype?", "I'll share a clickable link before our Thursday sync.", "Mình sẽ gửi liên kết bản mẫu bấm thử trước buổi họp thứ Năm."]
        ]
      },
      75: {
        title: "Thương lượng phạm vi ra mắt",
        goal: "Chốt bản MVP đúng hạn mà vẫn giữ giá trị cốt lõi cho người dùng.",
        tip: "Đề xuất rõ phần nào vào bản v1 và phần nào dời sang v1.1.",
        turns: [
          ["Leadership wants all five modules live next month.", "To hit next month reliably, I recommend launching the top two modules first.", "Để kịp tháng sau chắc chắn, mình đề xuất ra mắt hai phần quan trọng nhất trước."],
          ["What happens to the other three?", "We'll release them in phase two once we confirm user adoption.", "Ta sẽ phát hành ở đợt hai ngay khi xác nhận người dùng đón nhận tốt."],
          ["Can you summarize that for the exec update?", "Yes, I'll send a one-page rollout plan by end of day.", "Được, mình sẽ gửi kế hoạch triển khai một trang trước cuối ngày."]
        ]
      }
    }
  },
  sales: {
    id: "sales",
    name: "Sales, BD & Marketing",
    short: "Sales / MKT",
    desc: "Hỏi khai phá nhu cầu khách hàng, trình bày giá trị, xử lý từ chối và chốt hợp đồng.",
    keywords: ["pain point", "ROI", "decision maker", "follow-up", "budget", "timeline", "objection", "next step"],
    workOverrides: {
      8: "Soạn 5 email tiếp cận và follow-up khách hàng quốc tế, đọc to để kiểm tra xem có tự nhiên và không quá dài dòng không.",
      10: "Tập xử lý 3 lời từ chối kinh điển: quá đắt, chưa đúng thời điểm, cần hỏi thêm sếp."
    },
    dayOverrides: {
      31: {
        title: "Giới thiệu năng lực kinh doanh",
        goal: "Kể gọn thị trường, đối tượng khách hàng và cách bạn tạo ra tăng trưởng.",
        tip: "Chỉ nêu con số thật bạn có thể giải thích cách đạt được.",
        turns: [
          ["Walk me through your sales and growth experience.", "I help B2B teams turn inbound leads into long-term clients.", "Mình giúp các đội B2B chuyển đổi khách tiềm năng thành khách hàng lâu dài."],
          ["What's your strongest skill in client calls?", "Listening carefully so I can match our pitch to their real problem.", "Lắng nghe kỹ để điều chỉnh phần trình bày đúng vấn đề thật của họ."],
          ["How do you handle a quiet pipeline?", "I review past lost deals and run targeted outreach with fresh case studies.", "Mình xem lại các thương vụ cũ chưa chốt và tiếp cận có chọn lọc kèm ví dụ mới."]
        ]
      },
      61: {
        title: "Email follow-up sau cuộc gọi",
        goal: "Tóm tắt nhu cầu khách hàng, giá trị chính và đề xuất bước tiếp theo rõ ràng.",
        tip: "Mỗi email chỉ nên có đúng 1 lời kêu gọi hành động (CTA).",
        turns: [
          ["What should go in the follow-up email?", "A three-line recap of their goal, our proposal and a proposed time.", "Tóm tắt ba dòng về mục tiêu của họ, đề xuất của mình và khung giờ hẹn."],
          ["What if they haven't replied after four days?", "I send a short check-in asking if priorities have shifted.", "Mình gửi tin nhắn ngắn hỏi xem ưu tiên của họ có thay đổi không."],
          ["How do you keep it from sounding pushy?", "I focus on being helpful and give them an easy way to say not now.", "Mình giữ giọng hỗ trợ và cho họ cách từ chối nhẹ nhàng nếu chưa phù hợp."]
        ]
      },
      75: {
        title: "Xử lý từ chối về giá",
        goal: "Giữ vững giá trị thay vì giảm giá ngay, hỏi làm rõ ngân sách và phạm vi.",
        tip: "Luôn hỏi 'Compared to what?' hoặc xác nhận phần nào quan trọng nhất trước khi thương lượng.",
        turns: [
          ["Your pricing is higher than another vendor we spoke with.", "I hear you. Which part of the scope matters most to your team?", "Mình hiểu. Phần nào trong phạm vi dịch vụ quan trọng nhất với bên bạn?"],
          ["We mainly need fast onboarding and reliable support.", "That's where our package saves your team hours every week.", "Đó chính là điểm gói của bên mình giúp nhóm bạn tiết kiệm nhiều giờ mỗi tuần."],
          ["Can we start with a smaller pilot first?", "Yes, a thirty-day pilot is a great way to prove value before scaling.", "Được, chạy thử ba mươi ngày là cách rất tốt để chứng minh hiệu quả trước khi mở rộng."]
        ]
      }
    }
  },
  ops: {
    id: "ops",
    name: "Vận hành, CS & Văn phòng",
    short: "Ops / CS",
    desc: "Điều phối đối tác, xử lý khiếu nại, báo cáo tiến độ, SLA và phối hợp đa phòng ban.",
    keywords: ["turnaround time", "escalation", "root cause", "handoff", "SOP", "action plan", "alignment", "deadline"],
    workOverrides: {
      8: "Lưu 5 mẫu email xử lý sự cố và xác nhận lịch với đối tác nước ngoài vào sổ tay.",
      10: "Thực hành báo cáo ngắn 60 giây cho quản lý: tình trạng hiện tại, rủi ro và phương án đề xuất."
    },
    dayOverrides: {
      31: {
        title: "Giới thiệu vai trò vận hành",
        goal: "Giải thích rõ bạn giữ cho quy trình nào chạy trơn tru và giúp ai tiết kiệm thời gian.",
        tip: "Dùng động từ rõ: coordinate, streamline, track, resolve.",
        turns: [
          ["What do you manage day to day?", "I coordinate client onboarding and track weekly service levels.", "Mình điều phối việc tiếp nhận khách mới và theo dõi cam kết dịch vụ hằng tuần."],
          ["What do people rely on you for most?", "Keeping cross-team handoffs clear so nothing falls through the cracks.", "Giữ các bước bàn giao giữa các nhóm rõ ràng để không bỏ sót việc."],
          ["How do you handle busy periods?", "I triage urgent tickets first and communicate clear timelines early.", "Mình phân loại yêu cầu khẩn trước và báo mốc thời gian rõ từ sớm."]
        ]
      },
      75: {
        title: "Báo cáo sự cố & xoa dịu đối tác",
        goal: "Thông báo trễ hạn minh bạch, nêu nguyên nhân ngắn gọn và cam kết giờ khắc phục.",
        tip: "Đưa giải pháp ngay sau lời xin lỗi để giữ sự tin cậy.",
        turns: [
          ["Why is the monthly report delayed?", "We caught a data mismatch this morning and paused to verify it.", "Sáng nay nhóm phát hiện lệch số liệu nên tạm dừng để đối chiếu lại."],
          ["When will we receive the verified version?", "You'll have the corrected report in your inbox by three p.m.", "Bạn sẽ nhận bản đã đối chiếu trong hộp thư trước ba giờ chiều."],
          ["How will you avoid this next month?", "We're adding a checklist review one day before the deadline.", "Bên mình sẽ thêm bước rà soát theo danh mục trước hạn chót một ngày."]
        ]
      }
    }
  },
  freelance: {
    id: "freelance",
    name: "Freelancer & Làm việc Remote",
    short: "Freelance",
    desc: "Gọi discovery với khách ngoại, báo giá, chống phát sinh miễn phí và bàn giao bất đồng bộ.",
    keywords: ["deliverable", "revision round", "retainer", "out of scope", "async update", "time zone", "deposit", "handoff"],
    workOverrides: {
      4: "Hoàn thiện hồ sơ Upwork/LinkedIn và thư chào hàng ngắn 4 câu bám đúng vấn đề của khách.",
      10: "Thực hành chốt phạm vi, số vòng sửa, đặt cọc và xử lý khi khách xin thêm việc ngoài hợp đồng."
    },
    dayOverrides: {
      31: {
        title: "Chào hàng & giới thiệu dịch vụ",
        goal: "Trình bày gọn dịch vụ của bạn giúp khách giải quyết vấn đề gì trong 30 giây.",
        tip: "Bắt đầu từ kết quả khách nhận được thay vì chỉ kể về bản thân.",
        turns: [
          ["Tell me about the services you offer.", "I help remote founders turn rough ideas into clean, ready-to-launch assets.", "Mình giúp các nhà sáng lập làm việc từ xa biến ý tưởng thô thành sản phẩm sẵn sàng ra mắt."],
          ["How do you usually work across time zones?", "I share async updates every two days and keep one weekly overlap call.", "Mình gửi cập nhật bất đồng bộ hai ngày một lần và giữ một buổi họp chung mỗi tuần."],
          ["What's your availability this month?", "I can start next Monday with fifteen hours a week.", "Mình có thể bắt đầu từ thứ Hai tới với mười lăm giờ mỗi tuần."]
        ]
      },
      75: {
        title: "Chốt phí & phạm vi ngoài hợp đồng",
        goal: "Giữ ranh giới chuyên nghiệp khi khách nhờ thêm việc ngoài thỏa thuận ban đầu.",
        tip: "Luôn tách rõ phần trong gói và báo giá riêng lịch sự cho phần phát sinh.",
        turns: [
          ["Could you also redesign the extra landing page while you're in there?", "I'd be happy to help, though that's outside our current scope.", "Mình rất sẵn lòng hỗ trợ, nhưng phần đó nằm ngoài phạm vi hiện tại."],
          ["How much extra would that take?", "It adds two days and three hundred dollars as a separate add-on.", "Phần đó cần thêm hai ngày và ba trăm đô la như một hạng mục riêng."],
          ["Okay, let's finish the main milestone first.", "Great, I'll focus on Friday's handoff and we can revisit it next week.", "Tuyệt, mình tập trung vào bàn giao thứ Sáu rồi sang tuần ta xem tiếp nhé."]
        ]
      }
    }
  }
};

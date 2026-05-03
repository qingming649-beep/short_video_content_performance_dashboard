// 短视频示例数据
const videoData = [
    // 高播放低互动的异常数据
    {
        id: 1,
        title: "这是一个看起来很火的视频但互动很低",
        publishTime: "2026-04-30 18:20:00",
        duration: "00:45",
        playCount: 520000,
        likeCount: 1200,
        commentCount: 85,
        shareCount: 45,
        completionRate: 0.62,
        tags: ["剧情", "反转"],
        accountName: "剧情小剧场"
    },
    {
        id: 2,
        title: "另一个高播放但互动异常的视频",
        publishTime: "2026-04-28 20:15:00",
        duration: "01:20",
        playCount: 480000,
        likeCount: 850,
        commentCount: 62,
        shareCount: 28,
        completionRate: 0.58,
        tags: ["剧情", "反转"],
        accountName: "剧情小剧场"
    },
    
    // 疑似刷量数据（完播率异常低但播放量极高）
    {
        id: 3,
        title: "爆款视频但完播率极低疑似刷量",
        publishTime: "2026-04-25 16:30:00",
        duration: "02:15",
        playCount: 1200000,
        likeCount: 8500,
        commentCount: 2300,
        shareCount: 1200,
        completionRate: 0.12,
        tags: ["搞笑", "热门"],
        accountName: "搞笑达人"
    },
    
    // 正常表现好的视频
    {
        id: 4,
        title: "如何在3分钟学会这个技巧",
        publishTime: "2026-04-29 12:00:00",
        duration: "03:00",
        playCount: 150000,
        likeCount: 12000,
        commentCount: 850,
        shareCount: 2300,
        completionRate: 0.85,
        tags: ["教程", "技能"],
        accountName: "技能教学"
    },
    {
        id: 5,
        title: "这个方法太有效了，亲测有效",
        publishTime: "2026-04-27 09:30:00",
        duration: "01:45",
        playCount: 280000,
        likeCount: 25000,
        commentCount: 1800,
        shareCount: 4500,
        completionRate: 0.92,
        tags: ["生活", "实用"],
        accountName: "生活小妙招"
    },
    {
        id: 6,
        title: "最新热门舞蹈挑战来了",
        publishTime: "2026-04-26 21:00:00",
        duration: "00:30",
        playCount: 420000,
        likeCount: 35000,
        commentCount: 2200,
        shareCount: 6800,
        completionRate: 0.78,
        tags: ["舞蹈", "热门"],
        accountName: "舞蹈达人"
    },
    
    // 完播率突然下降的视频（同一账号之前完播率高，最近突然下降）
    {
        id: 7,
        title: "美食教程最新一期",
        publishTime: "2026-04-20 18:00:00",
        duration: "05:00",
        playCount: 85000,
        likeCount: 3200,
        commentCount: 180,
        shareCount: 450,
        completionRate: 0.25,
        tags: ["美食", "教程"],
        accountName: "美食博主"
    },
    {
        id: 8,
        title: "美食教程第12期",
        publishTime: "2026-04-15 18:00:00",
        duration: "04:30",
        playCount: 95000,
        likeCount: 5800,
        commentCount: 320,
        shareCount: 850,
        completionRate: 0.68,
        tags: ["美食", "教程"],
        accountName: "美食博主"
    },
    {
        id: 9,
        title: "美食教程第11期",
        publishTime: "2026-04-10 18:00:00",
        duration: "04:15",
        playCount: 110000,
        likeCount: 6500,
        commentCount: 420,
        shareCount: 1200,
        completionRate: 0.75,
        tags: ["美食", "教程"],
        accountName: "美食博主"
    },
    
    // 某标签内容连续表现差（"测试"标签的视频
    {
        id: 10,
        title: "测试视频1",
        publishTime: "2026-04-18 15:00:00",
        duration: "01:00",
        playCount: 1200,
        likeCount: 23,
        commentCount: 3,
        shareCount: 1,
        completionRate: 0.15,
        tags: ["测试"],
        accountName: "测试账号"
    },
    {
        id: 11,
        title: "测试视频2",
        publishTime: "2026-04-16 14:30:00",
        duration: "00:45",
        playCount: 980,
        likeCount: 18,
        commentCount: 2,
        shareCount: 0,
        completionRate: 0.12,
        tags: ["测试"],
        accountName: "测试账号"
    },
    {
        id: 12,
        title: "测试视频3",
        publishTime: "2026-04-14 16:00:00",
        duration: "01:15",
        playCount: 1500,
        likeCount: 35,
        commentCount: 5,
        shareCount: 2,
        completionRate: 0.18,
        tags: ["测试"],
        accountName: "测试账号"
    },
    
    // 更多正常数据
    {
        id: 13,
        title: "旅行vlog：周末好去处",
        publishTime: "2026-04-22 10:00:00",
        duration: "03:30",
        playCount: 180000,
        likeCount: 15000,
        commentCount: 950,
        shareCount: 3200,
        completionRate: 0.82,
        tags: ["旅行", "vlog"],
        accountName: "旅行日记"
    },
    {
        id: 14,
        title: "健身打卡第100天",
        publishTime: "2026-04-21 07:00:00",
        duration: "02:00",
        playCount: 95000,
        likeCount: 8500,
        commentCount: 420,
        shareCount: 1500,
        completionRate: 0.76,
        tags: ["健身", "励志"],
        accountName: "健身达人"
    },
    {
        id: 15,
        title: "职场新人必看的5个建议",
        publishTime: "2026-04-19 20:00:00",
        duration: "04:00",
        playCount: 220000,
        likeCount: 18000,
        commentCount: 1200,
        shareCount: 4800,
        completionRate: 0.88,
        tags: ["职场", "干货"],
        accountName: "职场导师"
    },
    {
        id: 16,
        title: "宠物日常：猫咪的一天",
        publishTime: "2026-04-17 19:30:00",
        duration: "01:30",
        playCount: 320000,
        likeCount: 28000,
        commentCount: 1500,
        shareCount: 5200,
        completionRate: 0.85,
        tags: ["宠物", "萌宠"],
        accountName: "萌宠乐园"
    },
    {
        id: 17,
        title: "数码测评：最新手机体验",
        publishTime: "2026-04-13 21:00:00",
        duration: "08:00",
        playCount: 150000,
        likeCount: 12000,
        commentCount: 850,
        shareCount: 2100,
        completionRate: 0.65,
        tags: ["数码", "测评"],
        accountName: "数码测评"
    },
    {
        id: 18,
        title: "音乐翻唱：经典老歌",
        publishTime: "2026-04-12 22:00:00",
        duration: "03:45",
        playCount: 280000,
        likeCount: 22000,
        commentCount: 1100,
        shareCount: 3800,
        completionRate: 0.80,
        tags: ["音乐", "翻唱"],
        accountName: "音乐达人"
    }
];

// 导出数据供其他模块使用
window.videoData = videoData;

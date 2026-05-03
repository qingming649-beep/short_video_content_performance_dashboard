// 数据处理和统计逻辑
const DataLogic = {
    // 计算互动率 = (点赞 + 评论 + 转发) / 播放量
    calculateInteractionRate: function(video) {
        if (video.playCount === 0) return 0;
        const totalInteractions = video.likeCount + video.commentCount + video.shareCount;
        return totalInteractions / video.playCount;
    },

    // 计算总统计数据
    calculateOverview: function(data) {
        const totalVideos = data.length;
        const totalPlays = data.reduce((sum, v) => sum + v.playCount, 0);
        
        const interactionRates = data.map(v => this.calculateInteractionRate(v));
        const avgInteraction = interactionRates.reduce((sum, r) => sum + r, 0) / totalVideos;
        
        const completionRates = data.map(v => v.completionRate);
        const avgCompletion = completionRates.reduce((sum, r) => sum + r, 0) / totalVideos;

        return {
            totalVideos,
            totalPlays,
            avgInteraction,
            avgCompletion
        };
    },

    // 按标签统计表现
    getTagPerformance: function(data) {
        const tagStats = {};
        
        data.forEach(video => {
            video.tags.forEach(tag => {
                if (!tagStats[tag]) {
                    tagStats[tag] = {
                        tag: tag,
                        videoCount: 0,
                        totalPlays: 0,
                        totalLikes: 0,
                        totalComments: 0,
                        totalShares: 0,
                        totalCompletion: 0
                    };
                }
                
                tagStats[tag].videoCount += 1;
                tagStats[tag].totalPlays += video.playCount;
                tagStats[tag].totalLikes += video.likeCount;
                tagStats[tag].totalComments += video.commentCount;
                tagStats[tag].totalShares += video.shareCount;
                tagStats[tag].totalCompletion += video.completionRate;
            });
        });

        // 计算平均指标
        return Object.values(tagStats).map(stat => ({
            ...stat,
            avgPlays: stat.totalPlays / stat.videoCount,
            avgLikes: stat.totalLikes / stat.videoCount,
            avgComments: stat.totalComments / stat.videoCount,
            avgShares: stat.totalShares / stat.videoCount,
            avgCompletion: stat.totalCompletion / stat.videoCount,
            avgInteractionRate: (stat.totalLikes + stat.totalComments + stat.totalShares) / stat.totalPlays
        }));
    },

    // 按互动率排行
    getInteractionRank: function(data, limit = 10) {
        const withInteraction = data.map(video => ({
            ...video,
            interactionRate: this.calculateInteractionRate(video)
        }));
        
        return withInteraction
            .sort((a, b) => b.interactionRate - a.interactionRate)
            .slice(0, limit);
    },

    // 按完播率排行
    getCompletionRank: function(data, limit = 10) {
        return [...data]
            .sort((a, b) => b.completionRate - a.completionRate)
            .slice(0, limit);
    },

    // 获取播放量与互动率关系数据
    getPlayInteractionData: function(data) {
        return data.map(video => ({
            title: video.title,
            plays: video.playCount,
            interactionRate: this.calculateInteractionRate(video),
            tags: video.tags.join(','),
            account: video.accountName
        }));
    },

    // 格式化数字（万/亿）
    formatNumber: function(num) {
        if (num >= 100000000) {
            return (num / 100000000).toFixed(2) + '亿';
        } else if (num >= 10000) {
            return (num / 10000).toFixed(1) + '万';
        }
        return num.toString();
    },

    // 格式化百分比
    formatPercent: function(rate) {
        return (rate * 100).toFixed(1) + '%';
    }
};

window.DataLogic = DataLogic;

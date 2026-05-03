// 异常识别逻辑
const AnomalyDetector = {
    // 配置阈值
    config: {
        // 高播放低互动：播放量阈值，互动率阈值（低于平均值的百分比）
        highPlayThreshold: 100000,
        interactionRateLowRatio: 0.3,
        
        // 完播率突然下降：下降比例阈值
        completionDropRatio: 0.5,
        
        // 标签连续表现差：视频数量阈值，平均完播率阈值
        tagPoorPerformanceCount: 3,
        tagPoorCompletionThreshold: 0.3,
        
        // 疑似刷量：播放量极高但完播率极低
        botPlayThreshold: 500000,
        botCompletionThreshold: 0.2
    },

    // 检测所有异常
    detectAll: function(data) {
        const anomalies = {
            highPlayLowInteraction: this.detectHighPlayLowInteraction(data),
            completionSuddenDrop: this.detectCompletionSuddenDrop(data),
            tagPoorPerformance: this.detectTagPoorPerformance(data),
            suspectedBotting: this.detectSuspectedBotting(data)
        };
        
        return anomalies;
    },

    // 检测：播放量高但互动低
    detectHighPlayLowInteraction: function(data) {
        // 计算整体平均互动率
        const avgInteractionRate = data.reduce((sum, v) => {
            return sum + DataLogic.calculateInteractionRate(v);
        }, 0) / data.length;
        
        const lowInteractionThreshold = avgInteractionRate * this.config.interactionRateLowRatio;
        
        const results = data.filter(video => {
            const interactionRate = DataLogic.calculateInteractionRate(video);
            return video.playCount >= this.config.highPlayThreshold && 
                   interactionRate < lowInteractionThreshold;
        }).map(video => ({
            ...video,
            interactionRate: DataLogic.calculateInteractionRate(video),
            avgInteractionRate: avgInteractionRate
        }));

        return {
            type: 'high_play_low_interaction',
            name: '播放量高但互动低',
            severity: results.length > 0 ? 'high' : 'low',
            count: results.length,
            videos: results,
            description: results.length > 0 
                ? `发现 ${results.length} 个视频播放量超过 ${this.config.highPlayThreshold/10000}万，但互动率显著低于平均水平（${(avgInteractionRate*100).toFixed(2)}%），可能存在刷量或内容质量问题。`
                : '未发现播放量高但互动低的异常视频。'
        };
    },

    // 检测：完播率突然下降
    detectCompletionSuddenDrop: function(data) {
        // 按账号分组
        const accountGroups = {};
        data.forEach(video => {
            if (!accountGroups[video.accountName]) {
                accountGroups[video.accountName] = [];
            }
            accountGroups[video.accountName].push(video);
        });

        const results = [];
        
        Object.keys(accountGroups).forEach(account => {
            const videos = accountGroups[account];
            if (videos.length < 3) return; // 至少需要3个视频才能判断趋势
            
            // 按发布时间排序
            const sortedVideos = [...videos].sort((a, b) => 
                new Date(a.publishTime) - new Date(b.publishTime)
            );
            
            // 检查最近的视频
            for (let i = 1; i < sortedVideos.length; i++) {
                const prevVideo = sortedVideos[i - 1];
                const currentVideo = sortedVideos[i];
                
                const dropRatio = 1 - (currentVideo.completionRate / prevVideo.completionRate);
                
                if (dropRatio >= this.config.completionDropRatio && prevVideo.completionRate > 0.5) {
                    results.push({
                        account: account,
                        prevVideo: prevVideo,
                        currentVideo: currentVideo,
                        dropRatio: dropRatio
                    });
                }
            }
        });

        return {
            type: 'completion_sudden_drop',
            name: '完播率突然下降',
            severity: results.length > 0 ? 'medium' : 'low',
            count: results.length,
            videos: results.map(r => r.currentVideo),
            details: results,
            description: results.length > 0 
                ? `发现 ${results.length} 个账号的最近视频完播率相比之前下降超过 ${this.config.completionDropRatio*100}%，建议检查最近视频的内容质量或时长设置。`
                : '未发现完播率突然下降的异常情况。'
        };
    },

    // 检测：某标签内容连续表现差
    detectTagPoorPerformance: function(data) {
        const tagStats = DataLogic.getTagPerformance(data);
        
        const results = tagStats.filter(tag => {
            return tag.videoCount >= this.config.tagPoorPerformanceCount && 
                   tag.avgCompletion < this.config.tagPoorCompletionThreshold;
        });

        return {
            type: 'tag_poor_performance',
            name: '标签内容连续表现差',
            severity: results.length > 0 ? 'medium' : 'low',
            count: results.length,
            tags: results,
            videos: results.length > 0 ? data.filter(v => 
                results.some(r => v.tags.includes(r.tag))
            ) : [],
            description: results.length > 0 
                ? `发现 ${results.length} 个标签的视频（${results.map(r => r.tag).join('、')}）连续 ${this.config.tagPoorPerformanceCount} 个以上视频完播率低于 ${this.config.tagPoorCompletionThreshold*100}%，建议评估该标签内容方向。`
                : '未发现标签内容连续表现差的情况。'
        };
    },

    // 检测：疑似刷量数据
    detectSuspectedBotting: function(data) {
        const results = data.filter(video => {
            // 播放量极高但完播率极低，且互动率也异常低
            const interactionRate = DataLogic.calculateInteractionRate(video);
            return video.playCount >= this.config.botPlayThreshold && 
                   video.completionRate < this.config.botCompletionThreshold &&
                   interactionRate < 0.01;
        }).map(video => ({
            ...video,
            interactionRate: DataLogic.calculateInteractionRate(video)
        }));

        return {
            type: 'suspected_botting',
            name: '疑似刷量数据',
            severity: results.length > 0 ? 'high' : 'low',
            count: results.length,
            videos: results,
            description: results.length > 0 
                ? `发现 ${results.length} 个视频播放量超过 ${this.config.botPlayThreshold/10000}万，但完播率低于 ${this.config.botCompletionThreshold*100}% 且互动率异常低，高度疑似存在刷量行为。`
                : '未发现疑似刷量的异常数据。'
        };
    },

    // 生成风险提示汇总
    generateRiskAlerts: function(anomalies) {
        const alerts = [];
        
        if (anomalies.highPlayLowInteraction.count > 0) {
            alerts.push({
                type: anomalies.highPlayLowInteraction.type,
                name: anomalies.highPlayLowInteraction.name,
                severity: anomalies.highPlayLowInteraction.severity,
                description: anomalies.highPlayLowInteraction.description,
                count: anomalies.highPlayLowInteraction.count
            });
        }
        
        if (anomalies.completionSuddenDrop.count > 0) {
            alerts.push({
                type: anomalies.completionSuddenDrop.type,
                name: anomalies.completionSuddenDrop.name,
                severity: anomalies.completionSuddenDrop.severity,
                description: anomalies.completionSuddenDrop.description,
                count: anomalies.completionSuddenDrop.count
            });
        }
        
        if (anomalies.tagPoorPerformance.count > 0) {
            alerts.push({
                type: anomalies.tagPoorPerformance.type,
                name: anomalies.tagPoorPerformance.name,
                severity: anomalies.tagPoorPerformance.severity,
                description: anomalies.tagPoorPerformance.description,
                count: anomalies.tagPoorPerformance.count
            });
        }
        
        if (anomalies.suspectedBotting.count > 0) {
            alerts.push({
                type: anomalies.suspectedBotting.type,
                name: anomalies.suspectedBotting.name,
                severity: anomalies.suspectedBotting.severity,
                description: anomalies.suspectedBotting.description,
                count: anomalies.suspectedBotting.count
            });
        }

        // 按严重程度排序：high > medium > low
        const severityOrder = { high: 0, medium: 1, low: 2 };
        alerts.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

        return alerts;
    }
};

window.AnomalyDetector = AnomalyDetector;

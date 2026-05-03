/**
 * 规则验证脚本
 * 用于验证统计口径和异常规则的正确性
 * 使用 data.js 中的示例数据进行逐项验证
 */

// 验证结果收集器
const VerificationResults = {
    results: [],
    passed: 0,
    failed: 0,
    
    addResult: function(category, testName, expected, actual, passed, message = '') {
        this.results.push({
            category,
            testName,
            expected,
            actual,
            passed,
            message
        });
        
        if (passed) {
            this.passed++;
        } else {
            this.failed++;
        }
    },
    
    getSummary: function() {
        return {
            total: this.results.length,
            passed: this.passed,
            failed: this.failed,
            passRate: this.results.length > 0 ? (this.passed / this.results.length * 100).toFixed(2) + '%' : '0%'
        };
    },
    
    getResultsByCategory: function() {
        const categories = {};
        this.results.forEach(r => {
            if (!categories[r.category]) {
                categories[r.category] = [];
            }
            categories[r.category].push(r);
        });
        return categories;
    },
    
    reset: function() {
        this.results = [];
        this.passed = 0;
        this.failed = 0;
    }
};

// 预期值定义（基于 data.js 中的示例数据手动计算）
const ExpectedValues = {
    // 基础统计
    overview: {
        totalVideos: 18,
        totalPlays: 4588680,
        avgInteractionRate: 0.068027,  // 约 6.80%
        avgCompletionRate: 0.597778      // 约 59.78%
    },
    
    // 互动率计算（关键视频）
    interactionRates: {
        // 高播放低互动的视频
        id1: 0.0025577,      // (1200+85+45)/520000 = 1330/520000
        id2: 0.0019583,      // (850+62+28)/480000 = 940/480000
        
        // 疑似刷量的视频
        id3: 0.01,            // (8500+2300+1200)/1200000 = 12000/1200000
        
        // 正常表现好的视频
        id5: 0.1117857,       // (25000+1800+4500)/280000 = 31300/280000
        id6: 0.1047619        // (35000+2200+6800)/420000 = 44000/420000
    },
    
    // 标签统计
    tags: {
        // "测试"标签：3个视频，完播率都很低
        "测试": {
            videoCount: 3,
            totalPlays: 3680,          // 1200 + 980 + 1500
            avgCompletion: 0.15,      // (0.15 + 0.12 + 0.18) / 3
            expectedAnomaly: true
        },
        
        // "热门"标签：2个视频
        "热门": {
            videoCount: 2,
            totalPlays: 1620000,      // 1200000 + 420000
            videoIds: [3, 6]
        },
        
        // "剧情"标签：2个视频
        "剧情": {
            videoCount: 2,
            totalPlays: 1000000,      // 520000 + 480000
            videoIds: [1, 2]
        }
    },
    
    // 互动率 Top 视频
    interactionRateTop: {
        // 按互动率从高到低排序
        top1: { id: 5, rate: 0.1117857 },      // 这个方法太有效了
        top2: { id: 14, rate: 0.1096842 },     // 健身打卡第100天
        top3: { id: 15, rate: 0.1090909 }      // 职场新人必看
    },
    
    // 完播率 Top 视频
    completionRateTop: {
        top1: { id: 5, rate: 0.92 },      // 这个方法太有效了
        top2: { id: 15, rate: 0.88 },     // 职场新人必看
        top3: { id: 4, rate: 0.85 }       // 如何在3分钟学会
    },
    
    // 异常检测预期
    anomalies: {
        // 播放量高但互动低：播放量>10万，互动率<平均的30%
        // 平均互动率约6.80%，30%即约2.04%
        highPlayLowInteraction: {
            expectedCount: 2,    // id1, id2
            expectedIds: [1, 2]
        },
        
        // 疑似刷量：播放量>50万，完播率<20%，互动率<1%
        suspectedBotting: {
            expectedCount: 1,    // id3
            expectedIds: [3]
        },
        
        // 完播率突然下降：同一账号，最近视频相比之前下降50%以上
        // 美食博主：id9(0.75) -> id8(0.68) -> id7(0.25)
        // id7相比id8下降了 (0.68-0.25)/0.68 = 63% > 50%
        completionSuddenDrop: {
            expectedCount: 1,
            expectedAccount: "美食博主",
            droppedVideoId: 7,
            previousVideoId: 8
        },
        
        // 标签连续表现差：3个以上视频，平均完播率<30%
        tagPoorPerformance: {
            expectedCount: 1,
            expectedTag: "测试"
        }
    }
};

// 验证函数
const Verifier = {
    // 比较数值（允许微小的浮点误差）
    compareNumbers: function(actual, expected, tolerance = 0.001) {
        return Math.abs(actual - expected) < tolerance;
    },
    
    // 验证基础统计
    verifyOverview: function() {
        const category = "基础统计";
        const overview = DataLogic.calculateOverview(videoData);
        
        // 总视频数
        VerificationResults.addResult(
            category,
            "总视频数",
            ExpectedValues.overview.totalVideos,
            overview.totalVideos,
            overview.totalVideos === ExpectedValues.overview.totalVideos,
            overview.totalVideos === ExpectedValues.overview.totalVideos ? 
                "正确" : `错误：预期 ${ExpectedValues.overview.totalVideos}，实际 ${overview.totalVideos}`
        );
        
        // 总播放量
        VerificationResults.addResult(
            category,
            "总播放量",
            ExpectedValues.overview.totalPlays,
            overview.totalPlays,
            overview.totalPlays === ExpectedValues.overview.totalPlays,
            overview.totalPlays === ExpectedValues.overview.totalPlays ? 
                "正确" : `错误：预期 ${ExpectedValues.overview.totalPlays}，实际 ${overview.totalPlays}`
        );
        
        // 平均互动率
        const interactionMatch = this.compareNumbers(
            overview.avgInteraction, 
            ExpectedValues.overview.avgInteractionRate,
            0.005
        );
        VerificationResults.addResult(
            category,
            "平均互动率",
            (ExpectedValues.overview.avgInteractionRate * 100).toFixed(2) + "%",
            (overview.avgInteraction * 100).toFixed(2) + "%",
            interactionMatch,
            interactionMatch ? 
                "正确（允许±0.5%误差）" : 
                `错误：预期 ${(ExpectedValues.overview.avgInteractionRate * 100).toFixed(2)}%，实际 ${(overview.avgInteraction * 100).toFixed(2)}%`
        );
        
        // 平均完播率
        const completionMatch = this.compareNumbers(
            overview.avgCompletion, 
            ExpectedValues.overview.avgCompletionRate,
            0.005
        );
        VerificationResults.addResult(
            category,
            "平均完播率",
            (ExpectedValues.overview.avgCompletionRate * 100).toFixed(2) + "%",
            (overview.avgCompletion * 100).toFixed(2) + "%",
            completionMatch,
            completionMatch ? 
                "正确（允许±0.5%误差）" : 
                `错误：预期 ${(ExpectedValues.overview.avgCompletionRate * 100).toFixed(2)}%，实际 ${(overview.avgCompletion * 100).toFixed(2)}%`
        );
    },
    
    // 验证互动率公式
    verifyInteractionRateFormula: function() {
        const category = "互动率公式";
        
        // 验证几个关键视频的互动率计算
        const testCases = [
            { id: 1, name: "高播放低互动视频1", expected: ExpectedValues.interactionRates.id1 },
            { id: 2, name: "高播放低互动视频2", expected: ExpectedValues.interactionRates.id2 },
            { id: 3, name: "疑似刷量视频", expected: ExpectedValues.interactionRates.id3 },
            { id: 5, name: "高互动视频1", expected: ExpectedValues.interactionRates.id5 },
            { id: 6, name: "高互动视频2", expected: ExpectedValues.interactionRates.id6 }
        ];
        
        testCases.forEach(tc => {
            const video = videoData.find(v => v.id === tc.id);
            const actualRate = DataLogic.calculateInteractionRate(video);
            const match = this.compareNumbers(actualRate, tc.expected, 0.0001);
            
            VerificationResults.addResult(
                category,
                `${tc.name} (id=${tc.id})`,
                (tc.expected * 100).toFixed(4) + "%",
                (actualRate * 100).toFixed(4) + "%",
                match,
                match ? 
                    "公式计算正确" : 
                    `错误：请检查互动率公式。公式应为：(点赞+评论+转发)/播放量`
            );
        });
    },
    
    // 验证标签统计口径
    verifyTagStatistics: function() {
        const category = "标签统计口径";
        const tagPerformance = DataLogic.getTagPerformance(videoData);
        
        // 验证"测试"标签
        const testTag = tagPerformance.find(t => t.tag === "测试");
        if (testTag) {
            const countMatch = testTag.videoCount === ExpectedValues.tags["测试"].videoCount;
            const playsMatch = testTag.totalPlays === ExpectedValues.tags["测试"].totalPlays;
            const completionMatch = this.compareNumbers(
                testTag.avgCompletion, 
                ExpectedValues.tags["测试"].avgCompletion,
                0.001
            );
            
            VerificationResults.addResult(
                category,
                '"测试"标签视频数量',
                ExpectedValues.tags["测试"].videoCount,
                testTag.videoCount,
                countMatch,
                countMatch ? "正确" : `错误：预期 ${ExpectedValues.tags["测试"].videoCount} 个视频`
            );
            
            VerificationResults.addResult(
                category,
                '"测试"标签总播放量',
                ExpectedValues.tags["测试"].totalPlays,
                testTag.totalPlays,
                playsMatch,
                playsMatch ? "正确" : `错误：预期 ${ExpectedValues.tags["测试"].totalPlays}`
            );
            
            VerificationResults.addResult(
                category,
                '"测试"标签平均完播率',
                (ExpectedValues.tags["测试"].avgCompletion * 100).toFixed(2) + "%",
                (testTag.avgCompletion * 100).toFixed(2) + "%",
                completionMatch,
                completionMatch ? "正确" : `错误：平均完播率计算应为所有视频完播率的平均值`
            );
        } else {
            VerificationResults.addResult(
                category,
                '"测试"标签统计',
                "应该存在",
                "未找到",
                false,
                "错误：未找到'测试'标签的统计数据"
            );
        }
        
        // 验证"热门"标签包含的视频（注意：一个视频可能有多个标签，所以统计时会重复计数）
        const hotTag = tagPerformance.find(t => t.tag === "热门");
        if (hotTag) {
            VerificationResults.addResult(
                category,
                '"热门"标签视频数量（多标签重复计数）',
                ExpectedValues.tags["热门"].videoCount,
                hotTag.videoCount,
                hotTag.videoCount === ExpectedValues.tags["热门"].videoCount,
                hotTag.videoCount === ExpectedValues.tags["热门"].videoCount ? 
                    "正确（按标签出现次数统计）" : 
                    `错误：注意统计口径是按标签出现次数，不是去重后的视频数`
            );
        }
    },
    
    // 验证互动率排行规则
    verifyInteractionRateRanking: function() {
        const category = "互动率排行规则";
        const rank = DataLogic.getInteractionRank(videoData, 10);
        
        // 验证 Top 1
        const top1 = rank[0];
        const top1Match = top1.id === ExpectedValues.interactionRateTop.top1.id;
        
        VerificationResults.addResult(
            category,
            "互动率 Top 1 视频",
            `id=${ExpectedValues.interactionRateTop.top1.id}: "${videoData.find(v => v.id === ExpectedValues.interactionRateTop.top1.id)?.title}"`,
            `id=${top1.id}: "${top1.title}"`,
            top1Match,
            top1Match ? 
                "正确（按互动率从高到低排序）" : 
                `错误：请检查排序规则是否为降序`
        );
        
        // 验证排序是否正确（互动率递减）
        let isSorted = true;
        for (let i = 1; i < rank.length; i++) {
            if (rank[i].interactionRate > rank[i-1].interactionRate) {
                isSorted = false;
                break;
            }
        }
        
        VerificationResults.addResult(
            category,
            "互动率排行顺序验证",
            "按互动率降序排列",
            isSorted ? "正确降序" : "排序错误",
            isSorted,
            isSorted ? 
                "排序规则正确" : 
                `错误：排行应该按互动率从高到低（降序）排列`
        );
    },
    
    // 验证完播率排行规则
    verifyCompletionRateRanking: function() {
        const category = "完播率排行规则";
        const rank = DataLogic.getCompletionRank(videoData, 10);
        
        // 验证 Top 1
        const top1 = rank[0];
        const top1Match = top1.id === ExpectedValues.completionRateTop.top1.id;
        
        VerificationResults.addResult(
            category,
            "完播率 Top 1 视频",
            `id=${ExpectedValues.completionRateTop.top1.id}: "${videoData.find(v => v.id === ExpectedValues.completionRateTop.top1.id)?.title}"`,
            `id=${top1.id}: "${top1.title}"`,
            top1Match,
            top1Match ? 
                "正确（按完播率从高到低排序）" : 
                `错误：请检查排序规则是否为降序`
        );
        
        // 验证排序是否正确（完播率递减）
        let isSorted = true;
        for (let i = 1; i < rank.length; i++) {
            if (rank[i].completionRate > rank[i-1].completionRate) {
                isSorted = false;
                break;
            }
        }
        
        VerificationResults.addResult(
            category,
            "完播率排行顺序验证",
            "按完播率降序排列",
            isSorted ? "正确降序" : "排序错误",
            isSorted,
            isSorted ? 
                "排序规则正确" : 
                `错误：排行应该按完播率从高到低（降序）排列`
        );
    },
    
    // 验证异常：播放量高但互动低
    verifyHighPlayLowInteraction: function() {
        const category = "异常检测：播放量高但互动低";
        const anomalies = AnomalyDetector.detectAll(videoData);
        const result = anomalies.highPlayLowInteraction;
        
        // 验证数量
        const countMatch = result.count === ExpectedValues.anomalies.highPlayLowInteraction.expectedCount;
        
        VerificationResults.addResult(
            category,
            "检测到的异常数量",
            ExpectedValues.anomalies.highPlayLowInteraction.expectedCount,
            result.count,
            countMatch,
            countMatch ? 
                "正确" : 
                `错误：规则为 播放量>=${AnomalyDetector.config.highPlayThreshold} 且 互动率<平均值的${AnomalyDetector.config.interactionRateLowRatio*100}%`
        );
        
        // 验证检测到的视频ID
        if (result.videos.length > 0) {
            const detectedIds = result.videos.map(v => v.id).sort();
            const expectedIds = ExpectedValues.anomalies.highPlayLowInteraction.expectedIds.sort();
            const idsMatch = JSON.stringify(detectedIds) === JSON.stringify(expectedIds);
            
            VerificationResults.addResult(
                category,
                "检测到的视频ID",
                `[${expectedIds.join(', ')}]`,
                `[${detectedIds.join(', ')}]`,
                idsMatch,
                idsMatch ? 
                    "正确" : 
                    `错误：请检查阈值设置。当前阈值：播放量>=${AnomalyDetector.config.highPlayThreshold}，互动率<平均值的${AnomalyDetector.config.interactionRateLowRatio*100}%`
            );
        }
    },
    
    // 验证异常：疑似刷量
    verifySuspectedBotting: function() {
        const category = "异常检测：疑似刷量";
        const anomalies = AnomalyDetector.detectAll(videoData);
        const result = anomalies.suspectedBotting;
        
        // 验证数量
        const countMatch = result.count === ExpectedValues.anomalies.suspectedBotting.expectedCount;
        
        VerificationResults.addResult(
            category,
            "检测到的异常数量",
            ExpectedValues.anomalies.suspectedBotting.expectedCount,
            result.count,
            countMatch,
            countMatch ? 
                "正确" : 
                `错误：规则为 播放量>=${AnomalyDetector.config.botPlayThreshold} 且 完播率<${AnomalyDetector.config.botCompletionThreshold*100}% 且 互动率<1%`
        );
        
        // 验证检测到的视频ID
        if (result.videos.length > 0) {
            const detectedIds = result.videos.map(v => v.id).sort();
            const expectedIds = ExpectedValues.anomalies.suspectedBotting.expectedIds.sort();
            const idsMatch = JSON.stringify(detectedIds) === JSON.stringify(expectedIds);
            
            VerificationResults.addResult(
                category,
                "检测到的视频ID",
                `[${expectedIds.join(', ')}]`,
                `[${detectedIds.join(', ')}]`,
                idsMatch,
                idsMatch ? 
                    "正确" : 
                    `错误：疑似刷量规则：播放量极高但没人看完，互动也极低`
            );
        }
    },
    
    // 验证异常：完播率突然下降
    verifyCompletionSuddenDrop: function() {
        const category = "异常检测：完播率突然下降";
        const anomalies = AnomalyDetector.detectAll(videoData);
        const result = anomalies.completionSuddenDrop;
        
        // 验证数量
        const countMatch = result.count === ExpectedValues.anomalies.completionSuddenDrop.expectedCount;
        
        VerificationResults.addResult(
            category,
            "检测到的异常数量",
            ExpectedValues.anomalies.completionSuddenDrop.expectedCount,
            result.count,
            countMatch,
            countMatch ? 
                "正确" : 
                `错误：规则为 同一账号最近视频相比之前完播率下降${AnomalyDetector.config.completionDropRatio*100}%以上`
        );
        
        // 验证检测到的账号
        if (result.details && result.details.length > 0) {
            const detectedAccount = result.details[0].account;
            const accountMatch = detectedAccount === ExpectedValues.anomalies.completionSuddenDrop.expectedAccount;
            
            VerificationResults.addResult(
                category,
                "检测到的异常账号",
                ExpectedValues.anomalies.completionSuddenDrop.expectedAccount,
                detectedAccount,
                accountMatch,
                accountMatch ? 
                    "正确" : 
                    `错误：美食博主的视频：id9(75%) -> id8(68%) -> id7(25%)，id7相比id8下降了63%`
            );
        }
    },
    
    // 验证异常：标签连续表现差
    verifyTagPoorPerformance: function() {
        const category = "异常检测：标签连续表现差";
        const anomalies = AnomalyDetector.detectAll(videoData);
        const result = anomalies.tagPoorPerformance;
        
        // 验证数量
        const countMatch = result.count === ExpectedValues.anomalies.tagPoorPerformance.expectedCount;
        
        VerificationResults.addResult(
            category,
            "检测到的异常数量",
            ExpectedValues.anomalies.tagPoorPerformance.expectedCount,
            result.count,
            countMatch,
            countMatch ? 
                "正确" : 
                `错误：规则为 同一标签${AnomalyDetector.config.tagPoorPerformanceCount}个以上视频，平均完播率<${AnomalyDetector.config.tagPoorCompletionThreshold*100}%`
        );
        
        // 验证检测到的标签
        if (result.tags && result.tags.length > 0) {
            const detectedTag = result.tags[0].tag;
            const tagMatch = detectedTag === ExpectedValues.anomalies.tagPoorPerformance.expectedTag;
            
            VerificationResults.addResult(
                category,
                "检测到的异常标签",
                ExpectedValues.anomalies.tagPoorPerformance.expectedTag,
                detectedTag,
                tagMatch,
                tagMatch ? 
                    "正确" : 
                    `错误："测试"标签有3个视频，平均完播率15% < 30%阈值`
            );
        }
    },
    
    // 执行所有验证
    runAll: function() {
        VerificationResults.reset();
        
        this.verifyOverview();
        this.verifyInteractionRateFormula();
        this.verifyTagStatistics();
        this.verifyInteractionRateRanking();
        this.verifyCompletionRateRanking();
        this.verifyHighPlayLowInteraction();
        this.verifySuspectedBotting();
        this.verifyCompletionSuddenDrop();
        this.verifyTagPoorPerformance();
        
        return VerificationResults;
    }
};

// 导出供页面使用
window.VerificationResults = VerificationResults;
window.ExpectedValues = ExpectedValues;
window.Verifier = Verifier;

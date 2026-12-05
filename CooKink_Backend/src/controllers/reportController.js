const Report = require('../models/Report');
const User = require('../models/User');
const { getReportTargetModel, getTargetOwnerId } = require('../utils/reportTarget');
const { notifySystem } = require('../services/notification.service');

const validReportReasons = [
  'spam',
  'sensitive_content',
  'harassment',
  'violence_or_hate',
  'false_information',
  'dangerous_food_info',
  'intellectual_property',
  'other',
];

const validReportTargetTypes = ['post', 'recipe', 'comment', 'rating', 'user'];

const createReport = async (req, res) => {
  try {
    const { reportTargetType, reportTargetId, reportReason, note = '' } = req.body;
    const reporterId = req.user.id || req.user._id;

    if (!validReportTargetTypes.includes(reportTargetType)) {
      return res.status(400).json({ message: 'Loại nội dung báo cáo không hợp lệ.' });
    }

    if (!validReportReasons.includes(reportReason)) {
      return res.status(400).json({ message: 'Lý do báo cáo không hợp lệ.' });
    }

    const cleanNote = note.trim();

    if (reportReason === 'other' && cleanNote.length < 5) {
      return res.status(400).json({ message: 'Vui lòng mô tả lý do báo cáo rõ hơn.' });
    }

    const TargetModel = getReportTargetModel(reportTargetType);

    if (!TargetModel) {
      return res.status(400).json({ message: 'Không hỗ trợ báo cáo loại nội dung này.' });
    }

    const target = await TargetModel.findById(reportTargetId);

    if (!target) {
      return res.status(404).json({ message: 'Không tìm thấy nội dung cần báo cáo.' });
    }

    if (target.isDeleted || target.contentStatus === 'deleted') {
      return res.status(400).json({ message: 'Nội dung này không còn khả dụng để báo cáo.' });
    }

    const reportedUserId = getTargetOwnerId(reportTargetType, target);

    if (!reportedUserId) {
      return res.status(400).json({ message: 'Không xác định được chủ sở hữu nội dung.' });
    }

    if (String(reportedUserId) === String(reporterId)) {
      return res.status(400).json({ message: 'Bạn không thể báo cáo nội dung của chính mình.' });
    }

    const report = await Report.create({
      reportTargetType,
      reportTargetId,
      reporter: reporterId,
      reportedUser: reportedUserId,
      reportReason,
      note: cleanNote,
    });

    await TargetModel.findByIdAndUpdate(reportTargetId, {
      $inc: { reportCount: 1 },
    });

    return res.status(201).json({
      message: 'Đã gửi báo cáo. Cảm ơn bạn đã giúp CooKink an toàn hơn.',
      report,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Bạn đã báo cáo nội dung này rồi.' });
    }
    return res.status(500).json({ message: 'Không thể gửi báo cáo.', error: error.message });
  }
};

const getAdminReports = async (req, res) => {
  try {
    const { status = 'pending', targetType, reason, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (status) filter.reportStatus = status;
    if (targetType) filter.reportTargetType = targetType;
    if (reason) filter.reportReason = reason;

    const skip = (Number(page) - 1) * Number(limit);

    const reports = await Report.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .populate('reporter', 'username name avatarUrl email')
      .populate('reportedUser', 'username name avatarUrl email warningCount')
      .populate('handledBy', 'username name avatarUrl')
      .lean();

    const total = await Report.countDocuments(filter);

    // Populate dynamic preview
    const reportsWithPreview = await Promise.all(
      reports.map(async (report) => {
        const TargetModel = getReportTargetModel(report.reportTargetType);
        let preview = null;

        if (TargetModel) {
          const target = await TargetModel.findById(report.reportTargetId).lean();
          if (target) {
            if (report.reportTargetType === 'post') {
              preview = {
                content: target.content,
                contentStatus: target.contentStatus,
                reportCount: target.reportCount,
              };
            } else if (report.reportTargetType === 'recipe') {
              preview = {
                title: target.title,
                image: target.coverImageUrl,
                description: target.description,
                contentStatus: target.contentStatus,
                reportCount: target.reportCount,
              };
            } else if (report.reportTargetType === 'comment') {
              preview = {
                content: target.content,
                contentStatus: target.contentStatus,
                reportCount: target.reportCount,
              };
            } else if (report.reportTargetType === 'rating') {
              preview = {
                ratingValue: target.rating,
                content: target.content,
                contentStatus: target.contentStatus,
                reportCount: target.reportCount,
              };
            }
          }
        }

        return { ...report, targetPreview: preview };
      })
    );

    return res.json({
      reports: reportsWithPreview,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Lỗi server.', error: error.message });
  }
};

const resolveReport = async (req, res) => {
  try {
    const { reportId } = req.params;
    const { adminAction, adminNote = '' } = req.body;
    const adminId = req.user.id || req.user._id;

    const validAdminActions = ['reject', 'hide', 'delete'];

    if (!validAdminActions.includes(adminAction)) {
      return res.status(400).json({ message: 'Hành động xử lý báo cáo không hợp lệ.' });
    }

    const report = await Report.findById(reportId);

    if (!report) {
      return res.status(404).json({ message: 'Không tìm thấy báo cáo.' });
    }

    if (report.reportStatus !== 'pending') {
      return res.status(400).json({ message: 'Báo cáo này đã được xử lý trước đó.' });
    }

    if (adminAction === 'reject') {
      report.reportStatus = 'rejected';
      report.adminAction = 'none';
      
      try {
        await notifySystem({
          recipient: report.reporter,
          title: 'Phản hồi báo cáo',
          message: 'Báo cáo của bạn đã được xem xét. Cảm ơn bạn đã đóng góp cho cộng đồng CooKink.',
          targetType: report.reportTargetType || 'system',
          targetId: report.reportTargetId || null,
        });
      } catch (err) {
        console.error('Lỗi gửi notification (reject report):', err);
      }
    }

    if (adminAction === 'hide' || adminAction === 'delete') {
      const TargetModel = getReportTargetModel(report.reportTargetType);

      if (!TargetModel) {
        return res.status(400).json({ message: 'Không hỗ trợ loại nội dung này.' });
      }

      const nextContentStatus = adminAction === 'hide' ? 'hidden' : 'deleted';

      const targetUpdate = { contentStatus: nextContentStatus };
      if (
        adminAction === 'delete' &&
        (report.reportTargetType === 'post' || report.reportTargetType === 'recipe')
      ) {
        targetUpdate.isDeleted = true;
        targetUpdate.isPublic = false;
      }

      await TargetModel.findByIdAndUpdate(report.reportTargetId, targetUpdate);

      await User.findByIdAndUpdate(report.reportedUser, {
        $inc: { warningCount: 1 },
      });

      report.reportStatus = 'resolved';
      report.adminAction = adminAction;

      try {
        if (report.reportedUser) {
          await notifySystem({
            recipient: report.reportedUser,
            title: 'Cảnh báo hệ thống',
            message: `Bài viết/Công thức của bạn đã bị ${adminAction === 'hide' ? 'ẩn' : 'xóa'} khỏi hệ thống do vi phạm chính sách của CooKink.`,
            targetType: report.reportTargetType || 'system',
            targetId: report.reportTargetId || null,
          });
        }
        
        if (report.reporter && String(report.reporter) !== String(report.reportedUser)) {
          await notifySystem({
            recipient: report.reporter,
            title: 'Phản hồi báo cáo',
            message: `Nội dung bạn báo cáo đã được ${adminAction === 'hide' ? 'ẩn' : 'xóa'} khỏi hệ thống. Cảm ơn bạn đã đóng góp cho cộng đồng CooKink.`,
            targetType: report.reportTargetType || 'system',
            targetId: report.reportTargetId || null,
          });
        }
      } catch (err) {
        console.error('Lỗi gửi notification trong resolveReport (hide/delete):', err);
      }
    }

    report.adminNote = adminNote.trim();
    report.handledBy = adminId;
    report.handledAt = new Date();

    await report.save();

    return res.json({ message: 'Đã xử lý báo cáo thành công.', report });
  } catch (error) {
    return res.status(500).json({ message: 'Không thể xử lý báo cáo.', error: error.message });
  }
};

module.exports = {
  createReport,
  getAdminReports,
  resolveReport,
};
